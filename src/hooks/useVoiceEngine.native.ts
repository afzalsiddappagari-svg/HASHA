// Android Native Hands-Free Voice Engine Hook for HASHA
// 100% Untouchable UI • Auto-Start on App Launch • RECORD_AUDIO Permission • Root-Level Persistence
// Noise Gate (confidence >= 0.65, min 2 alphabetic chars) • Hard Mic Abort (recognition.abort()) • Warm Startup Greeting

import { useState, useEffect, useRef, useCallback } from 'react';
import { Platform, PermissionsAndroid } from 'react-native';
import { useHashaStore } from '../store/useHashaStore';
import {
  handleConversationalTurn,
  ConversationalResponse,
} from '../engine/conversationalResponder';
import { exportRecordsToExcel } from '../engine/excelExporter';
import { speakStartupGreeting } from '../engine/femaleVoiceEngine';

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
  const hasSpokenStartupRef = useRef(false);
  const helperName = registeredHelper?.fullName || 'Padma';

  isSpeakingRef.current = isSpeaking;

  const hardAbortRecognition = useCallback(() => {
    setIsListening(false);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
      recognitionRef.current = null;
    }
  }, []);

  // Process completed voice utterance
  const processDirectSpeech = useCallback(
    async (transcriptText: string): Promise<ConversationalResponse> => {
      // Hard abort microphone BEFORE TTS starts
      hardAbortRecognition();
      setIsSpeaking(true);
      isSpeakingRef.current = true;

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
          hardAbortRecognition();
        },
        onSpeechDone: () => {
          // Resume listening 500ms after AI finishes speaking to prevent feedback loop
          setTimeout(() => {
            setIsSpeaking(false);
            isSpeakingRef.current = false;
            startNativeRecognition();
          }, 500);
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
    [isLoggedIn, helperName, registeredHelper, records, selectedDate, pendingTwoStepIntent, hardAbortRecognition]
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

          rec.onstart = () => {
            setIsListening(true);
            setStatusMessage('Listening...');
          };

          rec.onspeechstart = () => {
            if (!isSpeakingRef.current) {
              setStatusMessage('Listening...');
            }
          };

          rec.onresult = (e: any) => {
            if (isSpeakingRef.current) return;
            let interim = '';
            let finalStr = '';

            for (let i = e.resultIndex; i < e.results.length; ++i) {
              const res = e.results[i];
              if (res.isFinal) {
                const confidence = res[0]?.confidence;
                if (confidence !== undefined && confidence > 0 && confidence < 0.65) {
                  continue;
                }
                finalStr += res[0]?.transcript || '';
              } else {
                interim += res[0]?.transcript || '';
              }
            }

            const current = finalStr || interim;
            if (current) setLiveTranscript(current);

            const cleanFinal = finalStr.trim();
            const hasHumanSpeech = /[a-zA-Z\u0C00-\u0C7F\u0900-\u097F\u0B80-\u0BFF\u0C80-\u0CFF]{2,}/.test(cleanFinal);

            if (cleanFinal && hasHumanSpeech) {
              processDirectSpeech(cleanFinal);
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

  // Request permission and start continuous listening immediately on mount
  useEffect(() => {
    if (isLoggedIn && registeredHelper?.fullName && !hasSpokenStartupRef.current) {
      hasSpokenStartupRef.current = true;
      const lang = registeredHelper.preferredLang || 'Telugu';
      const bcp = registeredHelper.primaryLang || 'te-IN';

      hardAbortRecognition();
      setIsSpeaking(true);
      isSpeakingRef.current = true;

      speakStartupGreeting(registeredHelper.fullName, lang, bcp, {
        onStart: () => {
          setIsSpeaking(true);
          isSpeakingRef.current = true;
          hardAbortRecognition();
        },
        onDone: () => {
          setTimeout(() => {
            setIsSpeaking(false);
            isSpeakingRef.current = false;
            startNativeRecognition();
          }, 500);
        },
      });
    } else {
      startNativeRecognition();
    }

    return () => {
      hardAbortRecognition();
    };
  }, [isLoggedIn, registeredHelper, hardAbortRecognition, startNativeRecognition]);

  return {
    isListening,
    isSpeaking,
    needsGestureWake: false, // Android native does not require browser gesture wake
    liveTranscript,
    statusMessage: isSpeaking ? 'Speaking...' : statusMessage,
    lastReply,
    lastResponse,
    startListening: startNativeRecognition,
    stopListening: hardAbortRecognition,
    handleWakeTap: () => {},
    processDirectSpeech,
  };
}
