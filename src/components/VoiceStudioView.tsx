// Clean Voice-Only Studio View for HASHA (Web & Universal)
// Pure Ambient Medical Teal (#0F766E) Voice Orb • Live AI Subtitles
// Zero Text Boxes • Zero "Save / Update" Buttons • Zero Quick-Test Chips

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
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
          {isSpeaking ? 'AI Speaking' : 'Hands-Free Voice Active'}
        </Text>
        <Text style={styles.helperSub}>{helperName} garu • Continuous Voice Assistant</Text>
      </View>

      {/* Pure Ambient Breathing Voice Orb (Centered Medical Teal #0F766E) */}
      <View style={styles.orbContainer}>
        {/* Outer Aura Ring */}
        <Animated.View
          style={[
            styles.auraOuter,
            {
              transform: [{ scale: pulseAnim }],
              opacity: opacityAnim,
              backgroundColor: isSpeaking ? '#0284C720' : '#0F766E20',
              borderColor: isSpeaking ? '#0284C7' : '#0F766E',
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
              backgroundColor: isSpeaking ? '#0284C735' : '#0F766E35',
            },
          ]}
        />
        {/* Core Voice Orb */}
        <View
          style={[
            styles.orbCore,
            { backgroundColor: isSpeaking ? '#0284C7' : '#0F766E' },
          ]}
        >
          <Ionicons
            name={isSpeaking ? 'volume-high' : 'mic'}
            size={40}
            color="#FFFFFF"
          />
        </View>
      </View>

      {/* Live AI Subtitle & Status Box */}
      <View style={styles.statusBox}>
        <Text style={styles.statusTitle}>
          {isSpeaking ? 'Speaking...' : isListening ? 'Listening...' : statusMessage}
        </Text>

        {liveTranscript ? (
          <Text style={styles.liveSpeechText}>"{liveTranscript}"</Text>
        ) : lastReply ? (
          <Text style={styles.aiReplyText}>{lastReply}</Text>
        ) : (
          <Text style={styles.hintText}>
            Speak patient details, edit by name & number, or say "Records open cheyyi"
          </Text>
        )}
      </View>

      {/* Recent Activity Live Patient Cards */}
      {recentRecords.length > 0 && (
        <View style={styles.recentActivityCard}>
          <Text style={styles.recentTitle}>Recent Patient Records</Text>
          {recentRecords.map((rec) => (
            <View key={rec.id} style={styles.recordPill}>
              <Ionicons name="checkmark-circle" size={16} color="#0F766E" />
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
  },
  headerArea: {
    alignItems: 'center',
    marginBottom: 8,
  },
  salutationText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
  },
  helperSub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  orbContainer: {
    width: 240,
    height: 240,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 18,
  },
  auraOuter: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 1.5,
  },
  auraMiddle: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
  },
  orbCore: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  statusBox: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 20,
    paddingHorizontal: 24,
    alignItems: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 16,
  },
  statusTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F766E',
    marginBottom: 6,
  },
  liveSpeechText: {
    fontSize: 15,
    color: '#0F172A',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  aiReplyText: {
    fontSize: 15,
    color: '#334155',
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 22,
  },
  hintText: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 20,
  },
  recentActivityCard: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 8,
  },
  recentTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  recordPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 8,
  },
  recordName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  recordMeta: {
    fontSize: 12,
    color: '#64748B',
    flex: 1,
  },
});
