import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { parseVoiceInput, detectLanguage } from '../engine/voiceParser';
import { useHashaStore } from '../store/useHashaStore';

interface VoiceCaptureCardProps {
  onProcessed?: (summary: string) => void;
}

export const VoiceCaptureCard: React.FC<VoiceCaptureCardProps> = ({ onProcessed }) => {
  const { addVisit, updateVisitByNameOrHouse, setNotification } = useHashaStore();

  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [statusBadge, setStatusBadge] = useState<string>(
    '🌐 Auto-Detect: Telugu • Hindi • English → Standardized Govt English'
  );
  const [lastActionSummary, setLastActionSummary] = useState<string | null>(null);

  // Pulse animation for recording state
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    let animLoop: Animated.CompositeAnimation | null = null;
    if (isRecording) {
      animLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.18,
            duration: 700,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 700,
            useNativeDriver: true,
          }),
        ])
      );
      animLoop.start();
    } else {
      pulseAnim.setValue(1);
    }

    return () => {
      if (animLoop) animLoop.stop();
    };
  }, [isRecording]);

  // Handle SpeechRecognition on Web / Webview
  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const startRecording = () => {
    setLastActionSummary(null);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        try {
          const recognition = new SpeechRecognition();
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.lang = 'en-IN'; // accepts Indian accent English, Hindi, Telugu mixed

          recognition.onresult = (event: any) => {
            let current = '';
            for (let i = 0; i < event.results.length; i++) {
              current += event.results[i][0].transcript + ' ';
            }
            setTranscript(current.trim());
            const { badge } = detectLanguage(current);
            setStatusBadge(badge);
          };

          recognition.onerror = (e: any) => {
            console.warn('SpeechRecognition error:', e);
            setIsRecording(false);
          };

          recognition.onend = () => {
            setIsRecording(false);
          };

          recognition.start();
          recognitionRef.current = recognition;
          setIsRecording(true);
          setStatusBadge('🎙️ Listening... Speak naturally in Telugu, Hindi, or English');
          return;
        } catch (e) {
          console.warn('SpeechRecognition init error', e);
        }
      }
    }

    // Fallback simulation / active indicator if WebSpeech not supported
    setIsRecording(true);
    setStatusBadge('🎙️ Listening... Speak or paste dictation from Wispr Flow');
  };

  const stopRecording = () => {
    setIsRecording(false);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    if (transcript.trim()) {
      const { badge } = detectLanguage(transcript);
      setStatusBadge(badge);
    } else {
      setStatusBadge('🌐 Auto-Detect: Telugu • Hindi • English → Standardized Govt English');
    }
  };

  // Process the voice command (Add or Edit)
  const handleProcess = () => {
    if (!transcript.trim()) {
      setStatusBadge('⚠️ Please record or enter a visit note first.');
      return;
    }

    const result = parseVoiceInput(transcript);
    setStatusBadge(result.languageBadge);

    if (result.mode === 'EDIT_VISIT') {
      // Mode B: Hands-Free Voice Editing
      const target = result.targetQuery || '';
      const updateResult = updateVisitByNameOrHouse(target, {
        ...(result.visitData.age && result.visitData.age !== '—' ? { age: result.visitData.age } : {}),
        ...(result.visitData.houseNo && result.visitData.houseNo !== 'Unassigned'
          ? { houseNo: result.visitData.houseNo }
          : {}),
        ...(result.visitData.symptoms ? { symptoms: result.visitData.symptoms } : {}),
        ...(result.visitData.action ? { action: result.visitData.action } : {}),
        ...(result.visitData.priority ? { priority: result.visitData.priority } : {}),
      });

      if (updateResult.found) {
        const msg = `✅ Voice Edit Applied: Updated ${updateResult.name} (Cells highlighted in yellow)`;
        setLastActionSummary(msg);
        setNotification({
          type: 'success',
          title: 'Row Updated via Voice',
          message: msg,
          timestamp: Date.now(),
        });
        if (onProcessed) onProcessed(msg);
      } else {
        const msg = `⚠️ Beneficiary "${target}" not found in current register.`;
        setLastActionSummary(msg);
        setNotification({
          type: 'alert',
          title: 'Record Not Found',
          message: msg,
          timestamp: Date.now(),
        });
      }
    } else {
      // Mode A: Adding a Visit
      const newId = addVisit(result.visitData);
      const isHighRisk = result.visitData.priority === 'HIGH RISK';
      const msg = `✅ Added New Visit: ${result.visitData.patientName} (${result.visitData.houseNo}) ${
        isHighRisk ? '• 🚨 FLAGGED HIGH RISK' : ''
      }`;
      setLastActionSummary(msg);
      setNotification({
        type: isHighRisk ? 'alert' : 'success',
        title: isHighRisk ? '🚨 HIGH RISK Visit Flagged' : 'New Visit Registered',
        message: msg,
        timestamp: Date.now(),
      });
      if (onProcessed) onProcessed(msg);
    }
  };

  // Demo Chips handlers
  const handleChipClick = (text: string) => {
    setTranscript(text);
    const { badge } = detectLanguage(text);
    setStatusBadge(badge);
  };

  return (
    <View style={styles.card}>
      {/* Studio Header */}
      <View style={styles.cardHeader}>
        <View style={styles.headerTitleGroup}>
          <Ionicons name="mic-circle" size={24} color="#0F766E" />
          <Text style={styles.cardTitle}>Hands-Free Voice Capture Studio</Text>
        </View>
        <View style={styles.zeroDropdownBadge}>
          <Text style={styles.zeroDropdownText}>Zero Dropdowns</Text>
        </View>
      </View>

      <Text style={styles.cardSubtitle}>
        Speak naturally in Telugu, Hindi, or English. The multilingual engine automatically
        classifies clinical terms, assesses danger signs, and standardizes to Govt English.
      </Text>

      {/* Dynamic Auto-Detection Status Pill */}
      <View style={[styles.statusPill, isRecording && styles.statusPillRecording]}>
        <Text style={[styles.statusPillText, isRecording && styles.statusPillTextRecording]}>
          {statusBadge}
        </Text>
      </View>

      {/* Oversized 96px Central Microphone Button */}
      <View style={styles.micSection}>
        <Animated.View
          style={[
            styles.micPulseRing,
            isRecording && styles.micPulseRingActive,
            { transform: [{ scale: pulseAnim }] },
          ]}
        >
          <TouchableOpacity
            style={[styles.micButton, isRecording && styles.micButtonRecording]}
            onPress={toggleRecording}
            activeOpacity={0.85}
          >
            <Ionicons
              name={isRecording ? 'stop' : 'mic'}
              size={42}
              color="#FFFFFF"
            />
          </TouchableOpacity>
        </Animated.View>

        <Text style={[styles.micLabel, isRecording && styles.micLabelRecording]}>
          {isRecording
            ? 'Listening... Tap to Stop'
            : 'Tap & Speak Visit Note'}
        </Text>
      </View>

      {/* Live Transcript Preview Box */}
      <View style={styles.transcriptBox}>
        <View style={styles.transcriptHeader}>
          <Text style={styles.transcriptLabel}>Live Spoken Transcript / Dictation</Text>
          {transcript.length > 0 && (
            <TouchableOpacity onPress={() => setTranscript('')}>
              <Text style={styles.clearBtnText}>Clear</Text>
            </TouchableOpacity>
          )}
        </View>
        <TextInput
          style={styles.transcriptInput}
          value={transcript}
          onChangeText={(txt) => {
            setTranscript(txt);
            if (txt.trim()) {
              const { badge } = detectLanguage(txt);
              setStatusBadge(badge);
            }
          }}
          placeholder="Tap the microphone and speak, or test with quick sample chips below..."
          placeholderTextColor="#94A3B8"
          multiline
          numberOfLines={3}
        />
      </View>

      {/* Process Button */}
      <TouchableOpacity
        style={styles.processButton}
        onPress={handleProcess}
        activeOpacity={0.85}
      >
        <Ionicons name="flash" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
        <Text style={styles.processButtonText}>⚡ Process Voice Command</Text>
      </TouchableOpacity>

      {/* Success / Feedback Banner */}
      {!!lastActionSummary && (
        <View style={styles.actionBanner}>
          <Text style={styles.actionBannerText}>{lastActionSummary}</Text>
        </View>
      )}

      {/* 3 Quick One-Click Demo Chips */}
      <View style={styles.chipsSection}>
        <Text style={styles.chipsLabel}>Try Instant Voice Demos (1-Tap):</Text>
        
        <TouchableOpacity
          style={styles.chip}
          onPress={() =>
            handleChipClick(
              'House 19, Sunita Devi, age 25, 6 months pregnant, feeling dizzy, gave iron tablets'
            )
          }
          activeOpacity={0.8}
        >
          <View style={styles.chipTag}>
            <Text style={styles.chipTagText}>Sample Add (English)</Text>
          </View>
          <Text style={styles.chipContent}>
            "House 19, Sunita Devi, age 25, 6 months pregnant, feeling dizzy, gave iron tablets"
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.chip}
          onPress={() =>
            handleChipClick(
              'Inti number 31, Anitha, vayasu 24, 8 nelala garbhini, kaallu vaapu, referred to PHC'
            )
          }
          activeOpacity={0.8}
        >
          <View style={[styles.chipTag, { backgroundColor: '#FEF3C7' }]}>
            <Text style={[styles.chipTagText, { color: '#B45309' }]}>
              Sample Add (Telugu-English)
            </Text>
          </View>
          <Text style={styles.chipContent}>
            "Inti number 31, Anitha, vayasu 24, 8 nelala garbhini, kaallu vaapu, referred to PHC"
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.chip}
          onPress={() =>
            handleChipClick('Update Kavitha, age is 29 and house number 24')
          }
          activeOpacity={0.8}
        >
          <View style={[styles.chipTag, { backgroundColor: '#E0E7FF' }]}>
            <Text style={[styles.chipTagText, { color: '#3730A3' }]}>
              Sample Voice Edit
            </Text>
          </View>
          <Text style={styles.chipContent}>
            "Update Kavitha, age is 29 and house number 24"
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 6,
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginLeft: 8,
    flexShrink: 1,
  },
  zeroDropdownBadge: {
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  zeroDropdownText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F766E',
  },
  cardSubtitle: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 18,
    marginBottom: 14,
  },
  statusPill: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 16,
    alignItems: 'center',
  },
  statusPillRecording: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    textAlign: 'center',
  },
  statusPillTextRecording: {
    color: '#DC2626',
    fontWeight: '700',
  },
  micSection: {
    alignItems: 'center',
    marginVertical: 12,
  },
  micPulseRing: {
    width: 108,
    height: 108,
    borderRadius: 54,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 118, 110, 0.08)',
  },
  micPulseRingActive: {
    backgroundColor: 'rgba(220, 38, 38, 0.15)',
  },
  micButton: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#0F766E',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  micButtonRecording: {
    backgroundColor: '#DC2626',
    shadowColor: '#DC2626',
  },
  micLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F766E',
    marginTop: 10,
  },
  micLabelRecording: {
    color: '#DC2626',
  },
  transcriptBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 12,
    marginVertical: 12,
  },
  transcriptHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  transcriptLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  clearBtnText: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '600',
  },
  transcriptInput: {
    fontSize: 13,
    color: '#0F172A',
    minHeight: 52,
    textAlignVertical: 'top',
  },
  processButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0F766E',
    borderRadius: 12,
    paddingVertical: 12,
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
    marginBottom: 14,
  },
  processButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  actionBanner: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },
  actionBannerText: {
    color: '#065F46',
    fontSize: 12,
    fontWeight: '600',
  },
  chipsSection: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 12,
  },
  chipsLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  chip: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 8,
    marginBottom: 8,
  },
  chipTag: {
    alignSelf: 'flex-start',
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 4,
  },
  chipTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0369A1',
  },
  chipContent: {
    fontSize: 12,
    color: '#334155',
    fontStyle: 'italic',
  },
});
