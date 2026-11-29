// 100% Untouchable Android Voice Screen for HASHA
// Zero Tap Prompts • Zero Manual Mic Buttons • Zero Text Boxes • Pure Medical Teal Ambient Breathing Orb

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Redirect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useHashaStore } from '../../src/store/useHashaStore';
import { useVoiceEngine } from '../../src/hooks/useVoiceEngine.native';

export default function AndroidVoiceScreen() {
  const { isLoggedIn, isLoaded, registeredHelper, records } = useHashaStore();

  const voiceEngine = useVoiceEngine();
  const { isListening, isSpeaking, statusMessage, liveTranscript, lastReply } = voiceEngine;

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

  if (isLoaded && !isLoggedIn) {
    return <Redirect href="/(android)/login" />;
  }

  const helperName = registeredHelper?.fullName || 'Padma';
  const recentRecords = records.slice(0, 3);

  return (
    <View style={styles.container}>
      {/* Top Helper Salutation */}
      <View style={styles.headerArea}>
        <Text style={styles.salutationText}>
          {isSpeaking ? 'AI Speaking' : 'Continuous Voice Active'}
        </Text>
        <Text style={styles.helperSub}>{helperName} garu • Hands-Free Ready</Text>
      </View>

      {/* Pure Ambient Breathing Voice Aura / Orb (Untouchable) */}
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
        {/* Center Orb */}
        <View
          style={[
            styles.orbCore,
            { backgroundColor: isSpeaking ? '#BE3863' : '#D84B78' },
          ]}
        >
          <Ionicons
            name={isSpeaking ? 'volume-high' : 'mic'}
            size={36}
            color="#FFFFFF"
          />
        </View>
      </View>

      {/* Calm Status Caption & Live AI Subtitles */}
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

      {/* Recent Live Activity (Untouchable Readout) */}
      {recentRecords.length > 0 && (
        <View style={styles.recentActivityCard}>
          <Text style={styles.recentTitle}>Live Registered Patients</Text>
          {recentRecords.map((rec) => (
            <View key={rec.id} style={styles.recordPill}>
              <Ionicons name="checkmark-circle" size={16} color="#D84B78" />
              <Text style={styles.recordName}>{rec.patientName}</Text>
              <Text style={styles.recordMeta}>
                {rec.mobileNumber ? `• ${rec.mobileNumber}` : ''} {rec.age ? `• ${rec.age}y` : ''}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF8FA',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 28,
    paddingHorizontal: 20,
  },
  headerArea: {
    alignItems: 'center',
    marginTop: 8,
  },
  salutationText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2D1B22',
  },
  helperSub: {
    fontSize: 13,
    color: '#7A5C67',
    marginTop: 2,
    fontWeight: '500',
  },
  orbContainer: {
    width: 220,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
  },
  auraOuter: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 1.5,
  },
  auraMiddle: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
  },
  orbCore: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#D84B78',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 8,
  },
  statusBox: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F3DCE3',
    paddingVertical: 18,
    paddingHorizontal: 20,
    alignItems: 'center',
    shadowColor: '#2D1B22',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  statusTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#D84B78',
    marginBottom: 6,
  },
  liveSpeechText: {
    fontSize: 14,
    color: '#2D1B22',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  aiReplyText: {
    fontSize: 14,
    color: '#D84B78',
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 20,
  },
  hintText: {
    fontSize: 12,
    color: '#7A5C67',
    textAlign: 'center',
    lineHeight: 18,
  },
  recentActivityCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F3DCE3',
    padding: 14,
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
    paddingVertical: 6,
    paddingHorizontal: 10,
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
  },
});
