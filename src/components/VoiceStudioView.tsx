// Minimal Hands-Free Voice Studio View for HASHA
// Strict Female AI Voice • Dynamic Same-Language Reply • Medical Teal Focus Border (No Orange)

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useHashaStore } from '../store/useHashaStore';
import { parseVoiceInput } from '../engine/voiceParser';
import {
  speakFemaleMicGreeting,
  speakDynamicConfirmation,
  speakNavigationConfirmation,
  speakDateQueryConfirmation,
  speakExportConfirmation,
} from '../engine/femaleVoiceEngine';
import { exportRecordsToExcel } from '../engine/excelExporter';
import { useRouter } from 'expo-router';

export const VoiceStudioView: React.FC = () => {
  const {
    registeredHelper,
    addRecord,
    compoundUpdateRecord,
    selectedDate,
    setSelectedDate,
    setActiveTab,
    getFilteredRecords,
    getRecordsForDate,
  } = useHashaStore();

  let router: any = null;
  try {
    router = useRouter();
  } catch {}

  const [transcript, setTranscript] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);

  const recognitionRef = useRef<any>(null);

  const helperName = registeredHelper?.fullName || 'Padma';

  // Injects CSS on Web to eliminate any default orange focus outlines
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const styleId = 'hasha-teal-focus-reset';
      if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
          input:focus, textarea:focus {
            outline: none !important;
            box-shadow: none !important;
          }
        `;
        document.head.appendChild(style);
      }
    }
  }, []);

  // Toggle Microphone
  const handleToggleMic = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const startRecording = () => {
    // 1. Immediately speak polite female AI greeting
    speakFemaleMicGreeting(helperName, transcript);

    // 2. Browser SpeechRecognition if on Web
    if (typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        try {
          const recognition = new SpeechRecognition();
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.lang = registeredHelper?.primaryLang || 'en-IN';

          recognition.onresult = (event: any) => {
            let finalTranscript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
              finalTranscript += event.results[i][0].transcript;
            }
            if (finalTranscript) {
              setTranscript(finalTranscript);
            }
          };

          recognition.onerror = () => {
            setIsRecording(false);
          };

          recognition.onend = () => {
            setIsRecording(false);
          };

          recognition.start();
          recognitionRef.current = recognition;
          setIsRecording(true);
          setStatusMessage('Listening...');
          return;
        } catch (e) {
          console.warn('SpeechRecognition error', e);
        }
      }
    }

    setIsRecording(true);
    setStatusMessage('Listening...');
  };

  const stopRecording = () => {
    setIsRecording(false);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
  };

  // Process the spoken or entered voice note (Intents 1, 2, 3 + Edit + Add)
  const handleProcess = async () => {
    if (!transcript.trim()) return;

    setIsProcessing(true);
    const spokenUtterance = transcript;
    const result = parseVoiceInput(spokenUtterance, selectedDate);

    // Intent 1A: OPEN_RECORDS (Touchless Screen Navigation)
    if (result.mode === 'OPEN_RECORDS') {
      setActiveTab('records');
      if (Platform.OS !== 'web' && router) {
        try {
          router.push('/(android)/register');
        } catch {}
      }
      const { replyText } = speakNavigationConfirmation({
        helperName,
        targetTab: 'records',
        spokenText: spokenUtterance,
      });
      setStatusMessage(replyText);
      setIsSuccess(true);
    }
    // Intent 1B: OPEN_VOICE (Touchless Return to Voice)
    else if (result.mode === 'OPEN_VOICE') {
      setActiveTab('voice');
      if (Platform.OS !== 'web' && router) {
        try {
          router.push('/(android)/voice');
        } catch {}
      }
      const { replyText } = speakNavigationConfirmation({
        helperName,
        targetTab: 'voice',
        spokenText: spokenUtterance,
      });
      setStatusMessage(replyText);
      setIsSuccess(true);
    }
    // Intent 2: QUERY_DATE_RECORDS (Touchless Date Selection & Lookup)
    else if (result.mode === 'QUERY_DATE_RECORDS') {
      const targetDate = result.targetDate || selectedDate;
      setSelectedDate(targetDate);
      setActiveTab('records');
      if (Platform.OS !== 'web' && router) {
        try {
          router.push('/(android)/register');
        } catch {}
      }
      const recordsForDate = getRecordsForDate(targetDate);
      const { replyText } = speakDateQueryConfirmation({
        helperName,
        date: targetDate,
        count: recordsForDate.length,
        spokenText: spokenUtterance,
      });
      setStatusMessage(replyText);
      setIsSuccess(true);
    }
    // Intent 3: EXPORT_EXCEL (Touchless Excel Download)
    else if (result.mode === 'EXPORT_EXCEL') {
      const helperId = registeredHelper?.uniqueId || 'ASHA-1042';
      await exportRecordsToExcel({
        uniqueId: helperId,
        helperName,
        selectedDate,
        records: getFilteredRecords(),
      });
      const { replyText } = speakExportConfirmation({
        helperName,
        date: selectedDate,
        spokenText: spokenUtterance,
      });
      setStatusMessage(replyText);
      setIsSuccess(true);
    }
    // Compound Voice Edit (Patient Name + Mobile Number)
    else if (result.mode === 'EDIT_VISIT') {
      const editResult = await compoundUpdateRecord(
        result.targetName || '',
        result.targetMobile,
        {
          ...(result.record?.age !== '—' && result.record?.age ? { age: result.record.age } : {}),
          ...(result.record?.symptoms ? { symptoms: result.record.symptoms } : {}),
          ...(result.record?.action ? { action: result.record.action } : {}),
          ...(result.record?.priority ? { priority: result.record.priority } : {}),
        }
      );

      if (editResult.found && editResult.record) {
        const { replyText } = speakDynamicConfirmation({
          helperName,
          patientName: editResult.record.patientName,
          isEdit: true,
          fieldSummary: result.summary,
          spokenText: spokenUtterance,
        });
        setStatusMessage(replyText);
        setIsSuccess(true);
      } else {
        const notFound = `Record for ${result.targetName || 'patient'} not found.`;
        setStatusMessage(notFound);
        setIsSuccess(false);
      }
    }
    // Default: Add Patient Visit
    else if (result.record) {
      await addRecord({
        patientName: result.record.patientName,
        mobileNumber: result.record.mobileNumber,
        age: result.record.age,
        symptoms: result.record.symptoms,
        action: result.record.action,
        priority: result.record.priority,
        date: selectedDate,
      });

      const { replyText } = speakDynamicConfirmation({
        helperName,
        patientName: result.record.patientName,
        isEdit: false,
        spokenText: spokenUtterance,
      });

      setStatusMessage(replyText);
      setIsSuccess(true);
    }

    setIsProcessing(false);
    setTranscript('');
  };

  const handleDemoChip = (text: string) => {
    setTranscript(text);
  };

  return (
    <View style={styles.container}>
      {/* Central Microphone Touch Zone */}
      <View style={styles.micZone}>
        <TouchableOpacity
          style={[styles.micBtn, isRecording && styles.micBtnRecording]}
          onPress={handleToggleMic}
          activeOpacity={0.85}
        >
          <Ionicons
            name={isRecording ? 'radio' : 'mic'}
            size={44}
            color="#FFFFFF"
          />
        </TouchableOpacity>
        <Text style={styles.micLabel}>
          {isRecording ? 'Listening • Tap to Stop' : 'Tap to Speak'}
        </Text>
      </View>

      {/* Transcript Input Box (Teal Focus Border, Zero Orange) */}
      <View
        style={[
          styles.inputCard,
          isInputFocused && styles.inputCardFocused,
        ]}
      >
        <TextInput
          style={styles.textInput}
          placeholder="Speak or type patient details / voice edit command..."
          placeholderTextColor="#94A3B8"
          multiline
          numberOfLines={3}
          value={transcript}
          onChangeText={setTranscript}
          onFocus={() => setIsInputFocused(true)}
          onBlur={() => setIsInputFocused(false)}
        />
        <View style={styles.actionRow}>
          {transcript.trim().length > 0 && (
            <TouchableOpacity
              style={styles.clearBtn}
              onPress={() => setTranscript('')}
            >
              <Text style={styles.clearBtnText}>Clear</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[
              styles.processBtn,
              !transcript.trim() && styles.processBtnDisabled,
            ]}
            onPress={handleProcess}
            disabled={!transcript.trim() || isProcessing}
          >
            {isProcessing ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <View style={styles.btnContent}>
                <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                <Text style={styles.processBtnText}>Save / Update</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Status Feedback Toast */}
      {statusMessage ? (
        <View style={[styles.statusBox, isSuccess ? styles.statusSuccess : styles.statusAlert]}>
          <Ionicons
            name={isSuccess ? 'checkmark-circle' : 'alert-circle'}
            size={18}
            color={isSuccess ? '#047857' : '#DC2626'}
          />
          <Text style={[styles.statusText, isSuccess ? styles.statusTextSuccess : styles.statusTextAlert]}>
            {statusMessage}
          </Text>
        </View>
      ) : null}

      {/* Clean Demo Chips (Zero "Quick Voice Demos:" text clutter) */}
      <View style={styles.chipsRow}>
        <TouchableOpacity
          style={styles.chip}
          onPress={() => handleDemoChip('records open cheyyi')}
        >
          <Text style={styles.chipText}>records open cheyyi</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.chip}
          onPress={() => handleDemoChip('November 27 records chupinchu')}
        >
          <Text style={styles.chipText}>November 27 records</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.chip}
          onPress={() => handleDemoChip('yesterday records')}
        >
          <Text style={styles.chipText}>yesterday records</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.chip}
          onPress={() => handleDemoChip('export excel')}
        >
          <Text style={styles.chipText}>export excel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.chip}
          onPress={() =>
            handleDemoChip(
              'ee perutho unna manishi Kavitha and ee mobile number 9876543210 row lo unna ammayi age 29 marchu'
            )
          }
        >
          <Text style={styles.chipText}>Kavitha 9876543210 age 29</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.chip}
          onPress={() =>
            handleDemoChip(
              'Anitha mobile 9876543210 age 24, 8 months pregnant, kaallu vaapu, referred to PHC'
            )
          }
        >
          <Text style={styles.chipText}>Anitha 9876543210 (Preeclampsia)</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    gap: 16,
  },
  micZone: {
    alignItems: 'center',
    marginVertical: 12,
  },
  micBtn: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#0F766E',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  micBtnRecording: {
    backgroundColor: '#DC2626',
    shadowColor: '#DC2626',
  },
  micLabel: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
  },
  inputCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    padding: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
  },
  inputCardFocused: {
    borderColor: '#0F766E', // Crisp Medical Teal focus outline
    borderWidth: 1.5,
  },
  textInput: {
    fontSize: 15,
    color: '#0F172A',
    minHeight: 70,
    textAlignVertical: 'top',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 10,
  },
  clearBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  clearBtnText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  processBtn: {
    backgroundColor: '#0F766E',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  processBtnDisabled: {
    backgroundColor: '#94A3B8',
  },
  btnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  processBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  statusSuccess: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  statusAlert: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
  },
  statusTextSuccess: {
    color: '#047857',
  },
  statusTextAlert: {
    color: '#DC2626',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  chip: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipText: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '600',
  },
});
