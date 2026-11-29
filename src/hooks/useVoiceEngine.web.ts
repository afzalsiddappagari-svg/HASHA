// Web Voice Engine Hook for HASHA
// Manual Start & Stop Button Control • Never Auto-Stops on Speech Pauses
// Accumulates All Finalized Transcript Chunks into fullTranscriptBuffer
// Stops & Processes Utterance Strictly on User Tap 2 (Tap to Stop)

import { useState, useEffect, useRef, useCallback } from 'react';
import { useHashaStore } from '../store/useHashaStore';
import {
  handleConversationalTurn,
  ConversationalResponse,
} from '../engine/conversationalResponder';
import { exportRecordsToExcel } from '../engine/excelExporter';
import { runLlmVoiceAgent, isLlmAgentConfigured } from '../engine/llmVoiceAgent';
import { speakFemaleVoice } from '../engine/femaleVoiceEngine';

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
  const [statusMessage, setStatusMessage] = useState('Tap to Speak');
  const [lastReply, setLastReply] = useState('');
  const [lastResponse, setLastResponse] = useState<ConversationalResponse | null>(null);
  const [pendingTwoStepIntent, setPendingTwoStepIntent] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const isSpeakingRef = useRef(false);
  const manualRecordingActiveRef = useRef(false);
  const fullTranscriptBufferRef = useRef('');
  const helperName = registeredHelper?.fullName || 'Padma';

  isSpeakingRef.current = isSpeaking;

  // Hard abort recognition immediately
  const hardAbortRecognition = useCallback(() => {
    manualRecordingActiveRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
      recognitionRef.current = null;
    }
  }, []);

  // Process a completed utterance reading fresh store state (no stale closures)
  const processDirectSpeech = useCallback(
    async (transcriptText: string): Promise<ConversationalResponse> => {
      // Hard abort microphone BEFORE TTS starts
      hardAbortRecognition();
      setIsListening(false);
      setIsSpeaking(true);
      isSpeakingRef.current = true;
      setStatusMessage('Speaking...');

      // Read fresh store state via useHashaStore.getState()
      const freshStore = useHashaStore.getState();
      const freshHelper = freshStore.registeredHelper;
      const freshHelperName = freshHelper?.fullName || 'Padma';
      const freshRecords = freshStore.records;
      const freshDate = freshStore.selectedDate;

      // 1. Primary: Real LLM Structured Voice Agent (FreeLLMAPI Multi-Model Router)
      if (isLlmAgentConfigured()) {
        try {
          const llmRes = await runLlmVoiceAgent({
            transcript: transcriptText,
            registeredHelper: freshHelper,
            records: freshRecords,
            selectedDate: freshDate,
          });

          if (llmRes) {
            // Execute LLM Intent
            switch (llmRes.intent) {
              case 'UPSERT_RECORD': {
                if (llmRes.recordData) {
                  await freshStore.saveOrUpdateRecord({
                    id: llmRes.matchedRecordId,
                    patientName: llmRes.recordData.patientName || undefined,
                    mobileNumber: llmRes.recordData.mobileNumber || undefined,
                    age: llmRes.recordData.age || undefined,
                    symptoms: llmRes.recordData.symptoms || undefined,
                    action: llmRes.recordData.actionReferral || undefined,
                    priority: llmRes.recordData.priority || 'ROUTINE',
                    date: freshDate,
                  });
                }
                break;
              }
              case 'NAVIGATE_RECORDS': {
                freshStore.setActiveTab('records');
                options?.onNavigateTab?.('records');
                break;
              }
              case 'NAVIGATE_VOICE': {
                freshStore.setActiveTab('voice');
                options?.onNavigateTab?.('voice');
                break;
              }
              case 'QUERY_DATE': {
                if (llmRes.targetDate) {
                  freshStore.setActiveTab('records');
                  freshStore.setSelectedDate(llmRes.targetDate);
                  options?.onNavigateTab?.('records');
                }
                break;
              }
              case 'EXPORT_EXCEL': {
                exportRecordsToExcel({
                  records: freshStore.records,
                  helperName: freshHelperName,
                  uniqueId: freshHelper?.uniqueId || 'ASHA-1042',
                  selectedDate: freshDate,
                });
                break;
              }
              case 'CHAT':
              default:
                break;
            }

            // Speak natural female response in the exact language the Helper spoke
            speakFemaleVoice(llmRes.spokenReply, llmRes.replyLanguageBcp47, {
              onStart: () => {
                setIsSpeaking(true);
                isSpeakingRef.current = true;
                hardAbortRecognition();
              },
              onDone: () => {
                setIsSpeaking(false);
                isSpeakingRef.current = false;
                setStatusMessage('Tap to Speak');
              },
            });

            const respObj: ConversationalResponse = {
              intent: llmRes.intent === 'UPSERT_RECORD' ? 'RECORD_SAVED' : 'GREETING',
              replyText: llmRes.spokenReply,
              detectedLang: llmRes.replyLanguageBcp47,
              bcp47: llmRes.replyLanguageBcp47,
              patientName: llmRes.recordData?.patientName || undefined,
            };

            setLastResponse(respObj);
            setLastReply(llmRes.spokenReply);
            setPendingTwoStepIntent(null);
            return respObj;
          }
        } catch (llmErr) {
          console.warn('FreeLLMAPI agent error, falling back to local engine:', llmErr);
        }
      }

      // 2. Fallback: Clean local conversational responder when API key is empty or offline
      const resp = await handleConversationalTurn({
        rawTranscript: transcriptText,
        isLoggedIn: freshStore.isLoggedIn,
        helperName: freshHelperName,
        registeredHelper: freshHelper,
        records: freshRecords,
        selectedDate: freshDate,
        pendingTwoStepIntent,
        onNavigateTab: (tab) => {
          freshStore.setActiveTab(tab);
          options?.onNavigateTab?.(tab);
        },
        onSetDate: (d) => freshStore.setSelectedDate(d),
        onAddRecord: async (rec) => {
          await freshStore.addRecord(rec);
          return true;
        },
        onCompoundUpdate: async (p) => {
          return await freshStore.compoundUpdateRecord(p.patientName || '', p.mobileNumber || '', p.updates);
        },
        onSaveOrUpdateRecord: async (p) => {
          return await freshStore.saveOrUpdateRecord(p);
        },
        onExportExcel: () => {
          exportRecordsToExcel({
            records: freshStore.records,
            helperName: freshHelperName,
            uniqueId: freshHelper?.uniqueId || 'ASHA-1042',
            selectedDate: freshDate,
          });
        },
        onRegisterHelper: async (p) => {
          return await freshStore.registerHelper(p);
        },
        onSpeechStart: () => {
          setIsSpeaking(true);
          isSpeakingRef.current = true;
          hardAbortRecognition();
        },
        onSpeechDone: () => {
          // Reset state after AI finishes speaking — wait for user to tap to speak again
          setIsSpeaking(false);
          isSpeakingRef.current = false;
          setStatusMessage('Tap to Speak');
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
    [pendingTwoStepIntent, hardAbortRecognition, options]
  );

  // Tap 1 (Tap to Speak -> Listening... Tap to Stop):
  // Sets manualRecordingActive = true, sets continuous & interimResults, and starts listening.
  const startListening = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (isSpeakingRef.current) return;

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setStatusMessage('Voice recognition not supported in this browser');
      return;
    }

    // Set manual recording active and clear buffer
    manualRecordingActiveRef.current = true;
    fullTranscriptBufferRef.current = '';
    setLiveTranscript('');
    setIsListening(true);
    setStatusMessage('Listening... Tap to Stop');

    const spawnWebRecognition = () => {
      if (!manualRecordingActiveRef.current || isSpeakingRef.current) return;

      try {
        if (recognitionRef.current) {
          try {
            recognitionRef.current.abort();
          } catch {}
          recognitionRef.current = null;
        }

        const rec = new SpeechRecognition();
        rec.continuous = true;
        rec.interimResults = true;
        const currentHelper = useHashaStore.getState().registeredHelper;
        rec.lang = currentHelper?.primaryLang || currentHelper?.preferredLang || 'te-IN';

        rec.onstart = () => {
          if (manualRecordingActiveRef.current) {
            setIsListening(true);
            setNeedsGestureWake(false);
            setStatusMessage('Listening... Tap to Stop');
          }
        };

        rec.onspeechstart = () => {
          if (manualRecordingActiveRef.current) {
            setStatusMessage('Listening... Tap to Stop');
          }
        };

        // Accumulate all finalized chunks into fullTranscriptBufferRef
        rec.onresult = (event: any) => {
          if (isSpeakingRef.current || !manualRecordingActiveRef.current) return;

          let interim = '';
          let newFinal = '';

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            const res = event.results[i];
            if (res.isFinal) {
              const text = res[0]?.transcript?.trim();
              if (text) {
                newFinal += text + ' ';
              }
            } else {
              interim += res[0]?.transcript || '';
            }
          }

          if (newFinal) {
            fullTranscriptBufferRef.current = (
              fullTranscriptBufferRef.current +
              ' ' +
              newFinal
            ).trim();
          }

          const combinedCurrent = (
            fullTranscriptBufferRef.current +
            ' ' +
            interim
          ).trim();

          if (combinedCurrent) {
            setLiveTranscript(combinedCurrent);
          }
        };

        rec.onerror = (e: any) => {
          if (e.error === 'not-allowed') {
            manualRecordingActiveRef.current = false;
            setIsListening(false);
            setNeedsGestureWake(true);
            setStatusMessage('Microphone access blocked. Tap anywhere to enable voice.');
          } else if (e.error === 'no-speech') {
            // Ignore no-speech: Stay recording! Do not auto-stop on silence!
          }
        };

        rec.onend = () => {
          // Survive Speech Pauses / Gaps:
          // Inside recognition.onend, if manualRecordingActive === true, immediately restart!
          if (manualRecordingActiveRef.current && !isSpeakingRef.current) {
            setTimeout(() => {
              if (manualRecordingActiveRef.current && !isSpeakingRef.current) {
                spawnWebRecognition();
              }
            }, 60);
          } else {
            setIsListening(false);
          }
        };

        rec.start();
        recognitionRef.current = rec;
      } catch (err: any) {
        if (err.name === 'NotAllowedError') {
          manualRecordingActiveRef.current = false;
          setIsListening(false);
          setNeedsGestureWake(true);
        }
      }
    };

    spawnWebRecognition();
  }, [registeredHelper]);

  // Tap 2 (Tap to Stop):
  // Sets manualRecordingActive = false, stops speech recognition, and immediately processes fullTranscriptBuffer.
  const stopListening = useCallback(() => {
    manualRecordingActiveRef.current = false;
    setIsListening(false);
    setStatusMessage('Tap to Speak');

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        try {
          recognitionRef.current.abort();
        } catch {}
      }
      recognitionRef.current = null;
    }

    const completeUtterance = fullTranscriptBufferRef.current.trim();
    fullTranscriptBufferRef.current = '';

    if (
      completeUtterance &&
      /[a-zA-Z\u0C00-\u0C7F\u0900-\u097F\u0B80-\u0BFF\u0C80-\u0CFF]{2,}/.test(completeUtterance)
    ) {
      setLiveTranscript(completeUtterance);
      processDirectSpeech(completeUtterance);
    }
  }, [processDirectSpeech]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      hardAbortRecognition();
    };
  }, [hardAbortRecognition]);

  const handleWakeTap = () => {
    setNeedsGestureWake(false);
    startListening();
  };

  return {
    isListening,
    isSpeaking,
    needsGestureWake,
    liveTranscript,
    statusMessage: isSpeaking ? 'Speaking...' : statusMessage,
    lastReply,
    lastResponse,
    startListening,
    stopListening,
    handleWakeTap,
    processDirectSpeech,
  };
}
