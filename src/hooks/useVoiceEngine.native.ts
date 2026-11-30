// Android Native Voice Engine Hook for HASHA
// Manual Start & Stop Button Control • Never Auto-Stops on Speech Pauses
// Accumulates All Finalized Transcript Chunks into fullTranscriptBuffer
// Stops & Processes Utterance Strictly on User Tap 2 (Tap to Stop)

import { useState, useEffect, useRef, useCallback } from 'react';
import { Platform, PermissionsAndroid } from 'react-native';
import { useHashaStore } from '../store/useHashaStore';
import { exportRecordsToExcel } from '../engine/excelExporter';
import { runLlmVoiceAgent, isLlmAgentConfigured } from '../engine/llmVoiceAgent';
import { speakFemaleVoice } from '../engine/femaleVoiceEngine';

export interface ConversationalResponse {
  intent: 'RECORD_SAVED' | 'GREETING' | 'NAVIGATE' | 'EXCEL_EXPORT' | 'TWO_STEP_UPDATE_PROMPT';
  replyText: string;
  detectedLang?: string;
  bcp47?: string;
  patientName?: string;
}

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
  const lastCombinedTranscriptRef = useRef('');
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

      // 1. Primary: Real LLM Structured Voice Agent (FreeLLMAPI Multi-Model Router with seamless fallback)
      try {
        const llmRes = await runLlmVoiceAgent({
          transcript: transcriptText,
          registeredHelper: freshHelper,
          records: freshRecords,
          selectedDate: freshDate,
          todayDate: new Date().toISOString().split('T')[0],
          activeScreen: freshStore.activeTab || 'voice',
        });

        if (llmRes) {
          // 3. Execution Layer: Native LLM Tool Calling Dispatch
          if (llmRes.toolCall.tool === 'update_patient' && llmRes.toolCall.patient_id) {
            // In-Place DB Mutation: UPDATE patients SET ... WHERE id = $1
            // patients.map(p => p.id === patient_id ? { ...p, ...updates } : p)
            // Strictly guaranteed 0 duplicates!
            await freshStore.updateRecordById(llmRes.toolCall.patient_id, {
              patientName: llmRes.toolCall.updates?.name,
              mobileNumber: llmRes.toolCall.updates?.mobile,
              age:
                llmRes.toolCall.updates?.age !== undefined && llmRes.toolCall.updates?.age !== null
                  ? String(llmRes.toolCall.updates.age)
                  : undefined,
              symptoms: llmRes.toolCall.updates?.symptoms,
              action: llmRes.toolCall.updates?.action,
              priority: llmRes.toolCall.updates?.priority,
              date: freshDate,
            });
          } else if (llmRes.toolCall.tool === 'create_patient' && llmRes.toolCall.new_patient) {
            // New DB Insertion: INSERT INTO patients VALUES (...)
            await freshStore.addRecord({
              patientName: llmRes.toolCall.new_patient.name,
              mobileNumber: llmRes.toolCall.new_patient.mobile || '—',
              age:
                llmRes.toolCall.new_patient.age !== undefined && llmRes.toolCall.new_patient.age !== null
                  ? String(llmRes.toolCall.new_patient.age)
                  : '—',
              symptoms: llmRes.toolCall.new_patient.symptoms || 'Routine checkup',
              action: llmRes.toolCall.new_patient.action || 'Provided counseling',
              priority: llmRes.toolCall.new_patient.priority || 'ROUTINE',
              date: freshDate,
            });
          } else {
            // Plain text response (e.g. clarification, greetings, navigation query)
            // Zero table modification!
            const act = llmRes.target_action;
            const targetDate = llmRes.target_date;

            if (act === 'navigate_records') {
              freshStore.setActiveTab('records');
              options?.onNavigateTab?.('records');
              try {
                const { router } = require('expo-router');
                router.push('/(android)/register');
              } catch {}
            } else if (act === 'navigate_voice') {
              freshStore.setActiveTab('voice');
              options?.onNavigateTab?.('voice');
              try {
                const { router } = require('expo-router');
                router.push('/(android)/voice');
              } catch {}
            } else if (act === 'query_date' && targetDate) {
              freshStore.setSelectedDate(targetDate);
              freshStore.setActiveTab('records');
              options?.onNavigateTab?.('records');
              try {
                const { router } = require('expo-router');
                router.push('/(android)/register');
              } catch {}
            } else if (act === 'export_excel') {
              exportRecordsToExcel({
                records: freshStore.records,
                helperName: freshHelperName,
                uniqueId: freshHelper?.uniqueId || 'ASHA-1042',
                selectedDate: freshDate,
              });
            }
          }

          // 4. Natural Conversational Output: speaks & displays the LLM's natural reply
          const spoken = llmRes.conversational_reply || llmRes.reply;
          const replyLang = llmRes.reply_language_bcp47 || 'te-IN';

          speakFemaleVoice(spoken, replyLang, {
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
            intent: llmRes.toolCall.tool ? 'RECORD_SAVED' : 'GREETING',
            replyText: spoken,
            detectedLang: replyLang,
            bcp47: replyLang,
            patientName:
              llmRes.toolCall.updates?.name ||
              llmRes.toolCall.new_patient?.name ||
              undefined,
          };

          setLastResponse(respObj);
          setLastReply(spoken);
          setPendingTwoStepIntent(null);
          return respObj;
        }
      } catch (llmErr) {
        console.error('[FreeLLMAPI Error] Voice pipeline exception:', llmErr);
        const errMsg = 'FreeLLMAPI connection error. Please ensure FreeLLM gateway is running.';
        speakFemaleVoice(errMsg, 'en-IN', {
          onDone: () => {
            setIsSpeaking(false);
            isSpeakingRef.current = false;
            setStatusMessage('Tap to Speak');
          },
        });
        const errResp: ConversationalResponse = {
          intent: 'GREETING',
          replyText: errMsg,
          detectedLang: 'en-IN',
          bcp47: 'en-IN',
        };
        setLastResponse(errResp);
        setLastReply(errMsg);
        setIsSpeaking(false);
        isSpeakingRef.current = false;
        setStatusMessage('Tap to Speak');
        return errResp;
      }

      // Safe fallback if llmRes returned empty: ZERO broken rows inserted!
      const fallbackMsg = 'Voice processing completed.';
      const fallbackResp: ConversationalResponse = {
        intent: 'GREETING',
        replyText: fallbackMsg,
        detectedLang: 'en-IN',
        bcp47: 'en-IN',
      };
      setIsSpeaking(false);
      isSpeakingRef.current = false;
      setStatusMessage('Tap to Speak');
      return fallbackResp;
    },
    [hardAbortRecognition, options]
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
              lastCombinedTranscriptRef.current = current;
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

    const completeUtterance = (
      fullTranscriptBufferRef.current ||
      lastCombinedTranscriptRef.current ||
      liveTranscript
    ).trim();
    fullTranscriptBufferRef.current = '';
    lastCombinedTranscriptRef.current = '';

    if (
      completeUtterance &&
      /[a-zA-Z\u0C00-\u0C7F\u0900-\u097F\u0B80-\u0BFF\u0C80-\u0CFF]{2,}/.test(completeUtterance)
    ) {
      setLiveTranscript(completeUtterance);
      processDirectSpeech(completeUtterance);
    }
  }, [processDirectSpeech, liveTranscript]);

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
