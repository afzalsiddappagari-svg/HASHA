// Android Native Hands-Free Voice Engine Hook for HASHA
// 100% Untouchable UI • Auto-Start on App Launch • RECORD_AUDIO Permission • Root-Level Persistence

import { useState, useEffect, useRef, useCallback } from 'react';
import { Platform, PermissionsAndroid } from 'react-native';
import { useHashaStore } from '../store/useHashaStore';
import {
  handleConversationalTurn,
  ConversationalResponse,
} from '../engine/conversationalResponder';
import { exportRecordsToExcel } from '../engine/excelExporter';

export interface UseVoiceEngineReturn {
  isListening: boolean;
  isSpeaking: boolean;
  needsGestureWake: boolean;
  liveTranscript: string;
  statusMessage: string;
  lastReply: string;
  lastResponse: ConversationalResponse | null;
  startListening: () => void;
  stopListening: () => void;
  handleWakeTap: () => void;
  processDirectSpeech: (text: string) => Promise<ConversationalResponse>;
}

export function useVoiceEngine(options?: {
  onNavigateTab?: (tab: 'voice' | 'records') => void;
}): UseVoiceEngineReturn {
  const {
    isLoggedIn,
    registeredHelper,
    records,
    selectedDate,
    setSelectedDate,
    setActiveTab,
    addRecord,
    compoundUpdateRecord,
    registerHelper,
  } = useHashaStore();

  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [statusMessage, setStatusMessage] = useState('Listening...');
  const [lastReply, setLastReply] = useState('');
  const [lastResponse, setLastResponse] = useState<ConversationalResponse | null>(null);
  const [pendingTwoStepIntent, setPendingTwoStepIntent] = useState<string | null>(null);

  const isSpeakingRef = useRef(false);
  const recognitionRef = useRef<any>(null);
  const helperName = registeredHelper?.fullName || 'Padma';

  isSpeakingRef.current = isSpeaking;

  // Process completed voice utterance
  const processDirectSpeech = useCallback(
    async (transcriptText: string): Promise<ConversationalResponse> => {
      const resp = await handleConversationalTurn({
        rawTranscript: transcriptText,
        isLoggedIn,
        helperName,
        registeredHelper,
        records,
        selectedDate,
        pendingTwoStepIntent,
        onNavigateTab: (tab) => {
          setActiveTab(tab);
          options?.onNavigateTab?.(tab);
        },
        onSetDate: (d) => setSelectedDate(d),
        onAddRecord: async (rec) => {
          await addRecord(rec);
          return true;
        },
        onCompoundUpdate: async (p) => {
          return await compoundUpdateRecord(p.patientName || '', p.mobileNumber || '', p.updates);
        },
        onExportExcel: () => {
          exportRecordsToExcel({
            records,
            helperName,
            uniqueId: registeredHelper?.uniqueId || 'ASHA-1042',
            selectedDate,
          });
        },
        onRegisterHelper: async (p) => {
          return await registerHelper(p);
        },
        onSpeechStart: () => {
          setIsSpeaking(true);
          isSpeakingRef.current = true;
          // Pause listening during TTS speech so AI never hears itself
          stopNativeRecognition();
        },
        onSpeechDone: () => {
          // Resume listening 300ms after AI finishes speaking
          setTimeout(() => {
            setIsSpeaking(false);
            isSpeakingRef.current = false;
            startNativeRecognition();
          }, 300);
        },
      });

      setLastResponse(resp);
      setLastReply(resp.replyText);

      if (resp.intent === 'TWO_STEP_UPDATE_PROMPT') {
        setPendingTwoStepIntent('UPDATE_PROMPT');
      } else {
        setPendingTwoStepIntent(null);
      }

      return resp;
    },
    [isLoggedIn, helperName, registeredHelper, records, selectedDate, pendingTwoStepIntent]
  );

  const startNativeRecognition = useCallback(async () => {
    if (isSpeakingRef.current) return;

    // Check / Request Android Audio Record Permission
    if (Platform.OS === 'android') {
      try {
        const hasPermission = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO
        );
        if (!hasPermission) {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
            {
              title: 'Microphone Permission',
              message: 'HASHA uses continuous voice for untouchable hands-free logging.',
              buttonPositive: 'Allow',
            }
          );
          if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
            setStatusMessage('Microphone permission required');
            return;
          }
        }
      } catch (err) {
        console.warn('Permission error:', err);
      }
    }

    setIsListening(true);
    setStatusMessage('Listening...');

    // If Web Speech API is present in hybrid runtime
    if (typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        try {
          const rec = new SpeechRecognition();
          rec.continuous = true;
          rec.interimResults = true;
          rec.lang = registeredHelper?.primaryLang || 'en-IN';
          rec.onresult = (e: any) => {
            if (isSpeakingRef.current) return;
            let str = '';
            for (let i = e.resultIndex; i < e.results.length; ++i) {
              str += e.results[i][0].transcript;
            }
            if (str) setLiveTranscript(str);
            if (e.results[e.results.length - 1].isFinal && str.trim().length > 2) {
              processDirectSpeech(str.trim());
              setLiveTranscript('');
            }
          };
          rec.onend = () => {
            if (!isSpeakingRef.current) {
              try { rec.start(); } catch {}
            }
          };
          rec.start();
          recognitionRef.current = rec;
          return;
        } catch {}
      }
    }
  }, [registeredHelper, processDirectSpeech]);

  const stopNativeRecognition = useCallback(() => {
    setIsListening(false);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
      recognitionRef.current = null;
    }
  }, []);

  // Request permission and start continuous listening immediately on mount
  useEffect(() => {
    startNativeRecognition();

    return () => {
      stopNativeRecognition();
    };
  }, []);

  return {
    isListening,
    isSpeaking,
    needsGestureWake: false, // Android native does not require browser gesture wake
    liveTranscript,
    statusMessage: isSpeaking ? 'Speaking...' : statusMessage,
    lastReply,
    lastResponse,
    startListening: startNativeRecognition,
    stopListening: stopNativeRecognition,
    handleWakeTap: () => {},
    processDirectSpeech,
  };
}
