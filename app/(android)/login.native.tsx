// 100% Untouchable Zero-Tap Android Login & Onboarding Screen for HASHA
// Auto-Starts Listening on Launch • Zero Tap Prompts • Pure Ambient Breathing Orb

import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { HashaLogo } from '../../src/components/HashaLogo';
import { useHashaStore } from '../../src/store/useHashaStore';
import { useVoiceEngine } from '../../src/hooks/useVoiceEngine.native';
import { parseOnboardingSpeech } from '../../src/engine/voiceParser';
import { speakOnboardingWelcome } from '../../src/engine/femaleVoiceEngine';

export default function AndroidLoginScreen() {
  const router = useRouter();
  const { isRegistered, registeredHelper, registerHelper, loginWithId, isLoggedIn, isLoaded } =
    useHashaStore();

  const [spokenName, setSpokenName] = useState('');
  const [spokenId, setSpokenId] = useState('');
  const [spokenMobile, setSpokenMobile] = useState('');
  const [authNotice, setAuthNotice] = useState('Listening... Speak Name, Mobile & ID');
  const [isProcessing, setIsProcessing] = useState(false);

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

  // If already logged in, redirect to voice workspace
  useEffect(() => {
    if (isLoaded && isLoggedIn) {
      router.replace('/(android)/voice');
    }
  }, [isLoaded, isLoggedIn]);

  // Voice engine hook
  const voiceEngine = useVoiceEngine();
  const { isSpeaking, liveTranscript } = voiceEngine;

  // Process live speech for zero-tap onboarding or returning login
  useEffect(() => {
    if (!liveTranscript || isProcessing || isSpeaking) return;

    if (!isRegistered) {
      // First-time untouchable onboarding
      const res = parseOnboardingSpeech(liveTranscript);
      if (res.fullName) setSpokenName(res.fullName);
      if (res.uniqueId) setSpokenId(res.uniqueId);
      if (res.mobileNumber) setSpokenMobile(res.mobileNumber);

      if (res.fullName && res.uniqueId && res.mobileNumber) {
        setIsProcessing(true);
        setAuthNotice(`Creating account for ${res.fullName}...`);

        registerHelper({
          fullName: res.fullName,
          uniqueId: res.uniqueId,
          mobileNumber: res.mobileNumber,
          preferredLang: res.detectedLang,
          primaryLang: res.bcp47,
        }).then((ok) => {
          if (ok) {
            speakOnboardingWelcome(res.fullName, res.detectedLang, res.bcp47);
            setTimeout(() => {
              router.replace('/(android)/voice');
            }, 800);
          } else {
            setIsProcessing(false);
          }
        });
      }
    } else {
      // Returning Helper: match spoken ID
      const cleaned = liveTranscript.replace(/[^a-zA-Z0-9-]/g, '').toUpperCase();
      if (registeredHelper && cleaned.includes(registeredHelper.uniqueId.replace(/[^a-zA-Z0-9-]/g, ''))) {
        setIsProcessing(true);
        setAuthNotice(`Logging in ${registeredHelper.fullName}...`);
        loginWithId(registeredHelper.uniqueId).then((ok) => {
          if (ok) {
            router.replace('/(android)/voice');
          } else {
            setIsProcessing(false);
          }
        });
      }
    }
  }, [liveTranscript, isRegistered, registeredHelper, isProcessing, isSpeaking]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Centered HASHA Logo */}
      <View style={styles.logoRow}>
        <HashaLogo size={48} variant="vertical" showTagline={false} />
      </View>

      <Text style={styles.title}>
        {isRegistered ? 'Helper Authentication' : 'Untouchable Voice Onboarding'}
      </Text>

      {/* Pure Ambient Breathing Voice Aura / Orb */}
      <View style={styles.orbContainer}>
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

      {/* Status Caption */}
      <Text style={styles.statusCaption}>
        {isSpeaking ? 'Speaking...' : authNotice}
      </Text>

      {/* 3 Clean Display Fields (Populate Live via Speech) */}
      {!isRegistered ? (
        <View style={styles.fieldsCard}>
          <View style={styles.fieldRow}>
            <Ionicons name="person-outline" size={16} color="#D84B78" />
            <Text style={styles.fieldLabel}>Name:</Text>
            <Text style={styles.fieldValue}>{spokenName || 'Speak Name'}</Text>
          </View>
          <View style={styles.fieldRow}>
            <Ionicons name="card-outline" size={16} color="#D84B78" />
            <Text style={styles.fieldLabel}>ID:</Text>
            <Text style={styles.fieldValue}>{spokenId || 'Speak Unique ID'}</Text>
          </View>
          <View style={styles.fieldRow}>
            <Ionicons name="call-outline" size={16} color="#D84B78" />
            <Text style={styles.fieldLabel}>Mobile:</Text>
            <Text style={styles.fieldValue}>{spokenMobile || 'Speak Mobile'}</Text>
          </View>
        </View>
      ) : (
        <View style={styles.fieldsCard}>
          <Text style={styles.returningNotice}>
            Welcome back, {registeredHelper?.fullName || 'Helper'}! Speak your Unique ID (
            {registeredHelper?.uniqueId || 'ASHA-1042'}) to login hands-free.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#FFF8FA',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  logoRow: {
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2D1B22',
    textAlign: 'center',
    marginBottom: 8,
  },
  orbContainer: {
    width: 200,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 18,
  },
  auraOuter: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 1.5,
  },
  auraMiddle: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
  },
  orbCore: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#D84B78',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  statusCaption: {
    fontSize: 14,
    fontWeight: '600',
    color: '#D84B78',
    textAlign: 'center',
    marginBottom: 18,
  },
  fieldsCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F3DCE3',
    padding: 16,
    gap: 12,
    shadowColor: '#2D1B22',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#7A5C67',
    width: 50,
  },
  fieldValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#2D1B22',
    flex: 1,
  },
  returningNotice: {
    fontSize: 13,
    color: '#2D1B22',
    lineHeight: 20,
    textAlign: 'center',
  },
});
