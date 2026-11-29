// Web Hands-Free Voice Engine Hook for HASHA
// Auto-Start on Mount • Single-Gesture Browser Wake Fallback • Root-Level Persistence
// Noise Gate (confidence >= 0.65, min 2 alphabetic chars) • Hard Mic Abort (recognition.abort()) • Warm Startup Greeting

import { useState, useEffect, useRef, useCallback } from 'react';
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
  const [needsGestureWake, setNeedsGestureWake] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [statusMessage, setStatusMessage] = useState('Listening...');
  const [lastReply, setLastReply] = useState('');
  const [lastResponse, setLastResponse] = useState<ConversationalResponse | null>(null);
  const [pendingTwoStepIntent, setPendingTwoStepIntent] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const isSpeakingRef = useRef(false);
  const hasSpokenStartupRef = useRef(false);
  const helperName = registeredHelper?.fullName || 'Padma';

  isSpeakingRef.current = isSpeaking;

  // Hard abort recognition immediately
  const hardAbortRecognition = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
    }
  }, []);

  // Process a completed utterance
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
          // Restart recognition 500ms after TTS ends to guarantee zero speaker-to-mic loop
          setTimeout(() => {
            setIsSpeaking(false);
            isSpeakingRef.current = false;
            startListeningInternal();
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

  // Internal start listening function with strict noise filtering
  const startListeningInternal = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (isSpeakingRef.current) return;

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

      rec.onspeechstart = () => {
        if (!isSpeakingRef.current) {
          setStatusMessage('Listening...');
        }
      };

      rec.onspeechend = () => {
        // Human speech segment paused/ended
      };

      rec.onresult = (event: any) => {
        if (isSpeakingRef.current) return;

        let interim = '';
        let finalStr = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const res = event.results[i];
          if (res.isFinal) {
            // Confidence threshold check: reject low-confidence background noise (< 0.65)
            const confidence = res[0]?.confidence;
            if (confidence !== undefined && confidence > 0 && confidence < 0.65) {
              continue;
            }
            finalStr += res[0]?.transcript || '';
          } else {
            interim += res[0]?.transcript || '';
          }
        }

        const currentText = finalStr || interim;
        if (currentText) {
          setLiveTranscript(currentText);
        }

        // Strict Human-Speech Filter:
        // Execute ONLY when isFinal === true AND text has at least 2 alphabetic characters
        const cleanFinal = finalStr.trim();
        const hasHumanSpeech = /[a-zA-Z\u0C00-\u0C7F\u0900-\u097F\u0B80-\u0BFF\u0C80-\u0CFF]{2,}/.test(cleanFinal);

        if (cleanFinal && hasHumanSpeech) {
          processDirectSpeech(cleanFinal);
          setLiveTranscript('');
        }
      };

      rec.onerror = (e: any) => {
        if (e.error === 'not-allowed') {
          setNeedsGestureWake(true);
          setIsListening(false);
          setStatusMessage('Microphone access blocked. Tap anywhere to enable hands-free voice.');
        } else if (e.error === 'no-speech') {
          // Normal silence, auto-restarts in onend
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

  // Mount effect: Speak full warm greeting for existing Helper, then start continuous listening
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
            startListeningInternal();
          }, 500);
        },
      });
    } else {
      startListeningInternal();
    }

    return () => {
      hardAbortRecognition();
    };
  }, [isLoggedIn, registeredHelper, hardAbortRecognition, startListeningInternal]);

  const handleWakeTap = () => {
    setNeedsGestureWake(false);
    startListeningInternal();
  };

  const stopListening = () => {
    setIsListening(false);
    hardAbortRecognition();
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
