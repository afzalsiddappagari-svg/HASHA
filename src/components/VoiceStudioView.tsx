// Clean Voice-Only Studio View for HASHA (Web & Universal)
// Interactive Warm Rose Berry (#D84B78) "Tap to Speak" Mic Button • Live Spoken Transcript Preview
// Direct Patient Record Update & Creation • Zero Text Boxes • Zero "Save / Update" Buttons

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useHashaStore } from '../store/useHashaStore';
import { useVoiceEngine } from '../hooks/useVoiceEngine.web';

export const VoiceStudioView: React.FC = () => {
  const { registeredHelper, records } = useHashaStore();

  const voiceEngine = useVoiceEngine();
  const {
    isListening,
    isSpeaking,
    statusMessage,
    liveTranscript,
    lastReply,
    startListening,
    stopListening,
  } = voiceEngine;

  const helperName = registeredHelper?.fullName || 'Padma';

  // Ambient breathing aura animation
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(pulseAnim, {
            toValue: 1.25,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(opacityAnim, {
            toValue: 0.85,
            duration: 1500,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(opacityAnim, {
            toValue: 0.35,
            duration: 1500,
            useNativeDriver: true,
          }),
        ]),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [pulseAnim, opacityAnim]);

  const recentRecords = records.slice(0, 4);

  return (
    <View style={styles.container}>
      {/* Top Helper Salutation */}
      <View style={styles.headerArea}>
        <Text style={styles.salutationText}>
          {isSpeaking ? 'AI Speaking' : isListening ? 'Listening' : 'Voice Assistant'}
        </Text>
        <Text style={styles.helperSub}>{helperName} garu • Health Assistant</Text>
      </View>

      {/* Interactive Warm Rose Berry (#D84B78) Tap-to-Speak Mic Orb */}
      <View style={styles.orbWrapper}>
        <View style={styles.orbContainer}>
          {/* Outer Aura Ring */}
          <Animated.View
            style={[
              styles.auraOuter,
              {
                transform: [{ scale: pulseAnim }],
                opacity: opacityAnim,
                backgroundColor: isSpeaking ? '#BE386320' : '#D84B7820',
                borderColor: isSpeaking ? '#BE3863' : '#D84B78',
              },
            ]}
          />
          {/* Middle Aura Ring */}
          <Animated.View
            style={[
              styles.auraMiddle,
              {
                transform: [{ scale: pulseAnim }],
                opacity: opacityAnim,
                backgroundColor: isSpeaking ? '#BE386335' : '#D84B7835',
              },
            ]}
          />
          {/* Core Interactive Mic Button */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              if (isListening) {
                stopListening();
              } else {
                startListening();
              }
            }}
            disabled={isSpeaking}
            style={[
              styles.orbCore,
              { backgroundColor: isSpeaking ? '#BE3863' : '#D84B78' },
            ]}
            accessibilityLabel={isListening ? 'Tap to Stop' : 'Tap to Speak'}
            accessibilityRole="button"
          >
            <Ionicons
              name={isSpeaking ? 'volume-high' : isListening ? 'mic' : 'mic'}
              size={44}
              color="#FFFFFF"
            />
          </TouchableOpacity>
        </View>

        {/* Clear "Tap to Speak" / "Listening... Tap to Stop" Prompt Label */}
        <Text style={[styles.tapPromptText, isListening && styles.tapPromptActive]}>
          {isSpeaking
            ? 'Speaking...'
            : isListening
            ? 'Listening... Tap to Stop'
            : 'Tap to Speak'}
        </Text>
      </View>

      {/* Live AI Subtitle & Spoken Transcript Preview Box */}
      <View style={styles.statusBox}>
        {liveTranscript ? (
          <View style={styles.transcriptContainer}>
            <Text style={styles.transcriptLabel}>Spoken Transcript:</Text>
            <Text style={styles.liveSpeechText}>"{liveTranscript}"</Text>
          </View>
        ) : lastReply ? (
          <Text style={styles.aiReplyText}>{lastReply}</Text>
        ) : (
          <Text style={styles.hintText}>
            Tap to Speak and mention patient name, mobile & details (e.g. "Anitha 9876543210 symptoms normal")
          </Text>
        )}
      </View>

      {/* Recent Activity Live Patient Cards */}
      {recentRecords.length > 0 && (
        <View style={styles.recentActivityCard}>
          <Text style={styles.recentTitle}>Recent Patient Records</Text>
          {recentRecords.map((rec) => (
            <View key={rec.id} style={styles.recordPill}>
              <Ionicons name="checkmark-circle" size={16} color="#D84B78" />
              <Text style={styles.recordName}>{rec.patientName}</Text>
              <Text style={styles.recordMeta}>
                {rec.mobileNumber ? `• ${rec.mobileNumber}` : ''} {rec.age ? `• ${rec.age}y` : ''}{' '}
                {rec.symptoms ? `• ${rec.symptoms}` : ''}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 24,
    paddingHorizontal: 20,
    minHeight: 520,
    backgroundColor: '#FFF8FA',
  },
  headerArea: {
    alignItems: 'center',
    marginBottom: 8,
  },
  salutationText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2D1B22',
  },
  helperSub: {
    fontSize: 13,
    color: '#7A5C67',
    marginTop: 2,
    fontWeight: '500',
  },
  orbWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  orbContainer: {
    width: 220,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  auraOuter: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    borderWidth: 1.5,
  },
  auraMiddle: {
    position: 'absolute',
    width: 155,
    height: 155,
    borderRadius: 77.5,
  },
  orbCore: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#D84B78',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
    cursor: 'pointer' as any,
  },
  tapPromptText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#D84B78',
    marginTop: 10,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  tapPromptActive: {
    color: '#BE3863',
  },
  statusBox: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F3DCE3',
    paddingVertical: 18,
    paddingHorizontal: 22,
    alignItems: 'center',
    shadowColor: '#2D1B22',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 16,
  },
  transcriptContainer: {
    alignItems: 'center',
    width: '100%',
  },
  transcriptLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7A5C67',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  liveSpeechText: {
    fontSize: 15,
    color: '#2D1B22',
    textAlign: 'center',
    fontStyle: 'italic',
    fontWeight: '600',
  },
  aiReplyText: {
    fontSize: 15,
    color: '#D84B78',
    textAlign: 'center',
    fontWeight: '600',
    lineHeight: 22,
  },
  hintText: {
    fontSize: 13,
    color: '#7A5C67',
    textAlign: 'center',
    lineHeight: 20,
  },
  recentActivityCard: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F3DCE3',
    padding: 16,
    gap: 8,
  },
  recentTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7A5C67',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  recordPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FDECF1',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 8,
  },
  recordName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2D1B22',
  },
  recordMeta: {
    fontSize: 12,
    color: '#7A5C67',
    flex: 1,
  },
});
