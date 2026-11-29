// Web Hands-Free Voice Engine Hook for HASHA
// Auto-Start on Mount • Single-Gesture Browser Wake Fallback • Root-Level Persistence

import { useState, useEffect, useRef, useCallback } from 'react';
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
  const [needsGestureWake, setNeedsGestureWake] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [statusMessage, setStatusMessage] = useState('Listening...');
  const [lastReply, setLastReply] = useState('');
  const [lastResponse, setLastResponse] = useState<ConversationalResponse | null>(null);
  const [pendingTwoStepIntent, setPendingTwoStepIntent] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const isSpeakingRef = useRef(false);
  const helperName = registeredHelper?.fullName || 'Padma';

  isSpeakingRef.current = isSpeaking;

  // Process a completed utterance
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
          // Temporarily pause recognition so microphone never hears AI speaking
          if (recognitionRef.current) {
            try {
              recognitionRef.current.abort();
            } catch {}
          }
        },
        onSpeechDone: () => {
          // Resume 300ms after speech ends
          setTimeout(() => {
            setIsSpeaking(false);
            isSpeakingRef.current = false;
            startListeningInternal();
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

  // Internal start listening function
  const startListeningInternal = useCallback(() => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setStatusMessage('Voice recognition not supported in this browser');
      return;
    }

    try {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }

      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = registeredHelper?.primaryLang || 'en-IN';

      rec.onstart = () => {
        setIsListening(true);
        setNeedsGestureWake(false);
        setStatusMessage('Listening...');
      };

      rec.onresult = (event: any) => {
        if (isSpeakingRef.current) return;

        let interim = '';
        let finalStr = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalStr += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }

        const currentText = finalStr || interim;
        if (currentText) {
          setLiveTranscript(currentText);
        }

        if (finalStr && finalStr.trim().length > 2) {
          processDirectSpeech(finalStr.trim());
          setLiveTranscript('');
        }
      };

      rec.onerror = (e: any) => {
        if (e.error === 'not-allowed') {
          // Browser requires user gesture or permission blocked
          setNeedsGestureWake(true);
          setIsListening(false);
          setStatusMessage('Microphone access blocked. Tap anywhere to enable hands-free voice.');
        } else if (e.error === 'no-speech') {
          // Normal timeout, will auto-restart in onend
        }
      };

      rec.onend = () => {
        setIsListening(false);
        // Auto-reconnect continuous listening if not speaking and not blocked
        if (!isSpeakingRef.current && !needsGestureWake) {
          try {
            rec.start();
          } catch {}
        }
      };

      rec.start();
      recognitionRef.current = rec;
      setIsListening(true);
      setNeedsGestureWake(false);
    } catch (err: any) {
      if (err.name === 'NotAllowedError') {
        setNeedsGestureWake(true);
      }
    }
  }, [registeredHelper, needsGestureWake, processDirectSpeech]);

  // Attempt zero-tap auto-start on mount
  useEffect(() => {
    startListeningInternal();

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }
    };
  }, []);

  const handleWakeTap = () => {
    setNeedsGestureWake(false);
    startListeningInternal();
  };

  const stopListening = () => {
    setIsListening(false);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
  };

  return {
    isListening,
    isSpeaking,
    needsGestureWake,
    liveTranscript,
    statusMessage: isSpeaking ? 'Speaking...' : statusMessage,
    lastReply,
    lastResponse,
    startListening: startListeningInternal,
    stopListening,
    handleWakeTap,
    processDirectSpeech,
  };
}
