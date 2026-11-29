// Android Native Voice Engine Hook for HASHA
// Manual Start & Stop Button Control • Never Auto-Stops on Speech Pauses
// Accumulates All Finalized Transcript Chunks into fullTranscriptBuffer
// Stops & Processes Utterance Strictly on User Tap 2 (Tap to Stop)

import { useState, useEffect, useRef, useCallback } from 'react';
import { Platform, PermissionsAndroid } from 'react-native';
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
  const [liveTranscript, setLiveTranscript] = useState('');
  const [statusMessage, setStatusMessage] = useState('Tap to Speak');
  const [lastReply, setLastReply] = useState('');
  const [lastResponse, setLastResponse] = useState<ConversationalResponse | null>(null);
  const [pendingTwoStepIntent, setPendingTwoStepIntent] = useState<string | null>(null);

  const isSpeakingRef = useRef(false);
  const recognitionRef = useRef<any>(null);
  const manualRecordingActiveRef = useRef(false);
  const fullTranscriptBufferRef = useRef('');
  const helperName = registeredHelper?.fullName || 'Padma';

  isSpeakingRef.current = isSpeaking;

  const hardAbortRecognition = useCallback(() => {
    manualRecordingActiveRef.current = false;
    setIsListening(false);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
      recognitionRef.current = null;
    }
  }, []);

  // Process completed voice utterance reading fresh store state (no stale closures)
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

      // 2. Deterministic Fallback: Local Conversational Responder Engine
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
          // Reset state after AI finishes speaking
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

  const startListening = useCallback(async () => {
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
              message: 'HASHA uses microphone access for voice logging.',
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

    manualRecordingActiveRef.current = true;
    fullTranscriptBufferRef.current = '';
    setLiveTranscript('');
    setIsListening(true);
    setStatusMessage('Listening... Tap to Stop');

    const spawnNativeRecognition = () => {
      if (!manualRecordingActiveRef.current || isSpeakingRef.current) return;

      if (typeof window !== 'undefined') {
        const SpeechRecognition =
          (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (SpeechRecognition) {
          try {
            if (recognitionRef.current) {
              try { recognitionRef.current.abort(); } catch {}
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
                setStatusMessage('Listening... Tap to Stop');
              }
            };

            rec.onspeechstart = () => {
              if (manualRecordingActiveRef.current) {
                setStatusMessage('Listening... Tap to Stop');
              }
            };

            rec.onresult = (e: any) => {
              if (isSpeakingRef.current || !manualRecordingActiveRef.current) return;
              let interim = '';
              let newFinal = '';

              for (let i = e.resultIndex; i < e.results.length; ++i) {
                const res = e.results[i];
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

              const current = (fullTranscriptBufferRef.current + ' ' + interim).trim();
              if (current) setLiveTranscript(current);
            };

            rec.onerror = () => {
              // Ignore temporary silence errors, continue recording
            };

            rec.onend = () => {
              // Survive Speech Pauses / Gaps:
              if (manualRecordingActiveRef.current && !isSpeakingRef.current) {
                setTimeout(() => {
                  if (manualRecordingActiveRef.current && !isSpeakingRef.current) {
                    spawnNativeRecognition();
                  }
                }, 60);
              } else {
                setIsListening(false);
              }
            };

            rec.start();
            recognitionRef.current = rec;
          } catch {}
        }
      }
    };

    spawnNativeRecognition();
  }, [registeredHelper]);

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

  // Clean cleanup on unmount
  useEffect(() => {
    return () => {
      hardAbortRecognition();
    };
  }, [hardAbortRecognition]);

  return {
    isListening,
    isSpeaking,
    needsGestureWake: false,
    liveTranscript,
    statusMessage: isSpeaking ? 'Speaking...' : statusMessage,
    lastReply,
    lastResponse,
    startListening,
    stopListening,
    handleWakeTap: () => {},
    processDirectSpeech,
  };
}
