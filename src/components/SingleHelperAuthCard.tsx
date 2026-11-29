// Single-Helper Device-Locked Authentication Card for HASHA
// 3 Clean Fields (No Language Dropdown) • Medical Teal (#0F766E) Focus Ring (Zero Orange Outline)

import React, { useState, useEffect, useRef } from 'react';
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
import { HashaLogo } from './HashaLogo';
import { parseOnboardingSpeech } from '../engine/voiceParser';
import { speakOnboardingWelcome } from '../engine/femaleVoiceEngine';

interface SingleHelperAuthCardProps {
  onSuccess: () => void;
}

export const SingleHelperAuthCard: React.FC<SingleHelperAuthCardProps> = ({ onSuccess }) => {
  const { isRegistered, registeredHelper, registerHelper, loginWithId, resetDeviceRegistration } = useHashaStore();

  // Create Account State (3 Clean Fields Only)
  const [fullName, setFullName] = useState('');
  const [uniqueId, setUniqueId] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');

  // Returning Login State (1 Field)
  const [enteredId, setEnteredId] = useState('');

  // Voice Onboarding State
  const [detectedLang, setDetectedLang] = useState('Telugu');
  const [bcp47, setBcp47] = useState('te-IN');
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState('');
  const recognitionRef = useRef<any>(null);

  // Focus tracking for Teal outline (Zero Orange)
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Injects CSS on Web to strip any default browser orange/amber focus rings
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

  // Applies extracted speech entities and populates fields live
  const applyOnboardingTranscript = (spokenText: string) => {
    const res = parseOnboardingSpeech(spokenText);
    if (res.fullName) setFullName(res.fullName);
    if (res.uniqueId) setUniqueId(res.uniqueId);
    if (res.mobileNumber) setMobileNumber(res.mobileNumber);
    if (res.detectedLang) setDetectedLang(res.detectedLang);
    if (res.bcp47) setBcp47(res.bcp47);

    setVoiceNotice(`Detected: ${res.detectedLang} • ${res.fullName} • ${res.uniqueId} • ${res.mobileNumber}`);
    setTimeout(() => setVoiceNotice(''), 6000);
  };

  // Toggle natural speech onboarding
  const handleToggleVoiceOnboarding = () => {
    if (isListeningVoice) {
      setIsListeningVoice(false);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
      return;
    }

    if (typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        try {
          const rec = new SpeechRecognition();
          rec.continuous = false;
          rec.interimResults = false;
          // Set to en-IN before registration so regional speech & English code-words both capture cleanly
          rec.lang = 'en-IN';
          rec.onresult = (e: any) => {
            const transcript = e.results[0][0].transcript;
            setIsListeningVoice(false);
            if (transcript) {
              applyOnboardingTranscript(transcript);
            }
          };
          rec.onerror = () => setIsListeningVoice(false);
          rec.onend = () => setIsListeningVoice(false);
          rec.start();
          recognitionRef.current = rec;
          setIsListeningVoice(true);
          setVoiceNotice('Listening... Speak Name, Mobile & ID');
          return;
        } catch (e) {
          console.warn('SpeechRecognition error:', e);
        }
      }
    }

    setIsListeningVoice(true);
    setVoiceNotice('Listening... Speak Name, Mobile & ID');
  };

  // 1. Handle Create Account (Only 3 Fields)
  const handleCreateAccount = async () => {
    setErrorMsg('');
    if (!fullName.trim()) {
      setErrorMsg('Enter Full Name');
      return;
    }
    if (!uniqueId.trim()) {
      setErrorMsg('Enter Unique ID (e.g. ASHA-1042)');
      return;
    }
    if (!mobileNumber.trim() || mobileNumber.replace(/\D/g, '').length < 7) {
      setErrorMsg('Enter Mobile Number (minimum 7-10 digits)');
      return;
    }

    setIsSubmitting(true);
    const success = await registerHelper({
      fullName,
      preferredLang: detectedLang,
      primaryLang: bcp47,
      uniqueId,
      mobileNumber,
    });
    setIsSubmitting(false);

    if (success) {
      // Speak immediate culturally respectful female greeting in detected language
      speakOnboardingWelcome(fullName, detectedLang, bcp47);
      onSuccess();
    } else {
      setErrorMsg('Failed to create account. Try again.');
    }
  };

  // 2. Handle Returning Login
  const handleLogin = async () => {
    setErrorMsg('');
    if (!enteredId.trim()) {
      setErrorMsg('Enter your Unique ID');
      return;
    }

    setIsSubmitting(true);
    const success = await loginWithId(enteredId);
    setIsSubmitting(false);

    if (success) {
      onSuccess();
    } else {
      setErrorMsg('Invalid Unique ID for this device');
    }
  };

  const handlePrefillDemo = () => {
    setFullName('Padma');
    setUniqueId('ASHA-1042');
    setMobileNumber('9876543210');
  };

  const handlePrefillId = () => {
    if (registeredHelper) {
      setEnteredId(registeredHelper.uniqueId);
    }
  };

  return (
    <View style={styles.card}>
      {/* Centered HASHA Logo (Clean, No Subtitles) */}
      <View style={styles.logoRow}>
        <HashaLogo size={52} variant="vertical" showTagline={false} />
      </View>

      <Text style={styles.cardTitle}>
        {isRegistered ? 'Helper Login' : 'Create Account'}
      </Text>

      {errorMsg ? (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle" size={16} color="#DC2626" />
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : null}

      {!isRegistered ? (
        /* FIRST-TIME OPEN: Create Account Screen (3 Clean Fields Only) */
        <View style={styles.formContainer}>
          {/* Voice Onboarding Button */}
          <TouchableOpacity
            style={[
              styles.voiceOnboardingBtn,
              isListeningVoice && styles.voiceOnboardingBtnActive,
            ]}
            onPress={handleToggleVoiceOnboarding}
            activeOpacity={0.8}
          >
            <Ionicons
              name={isListeningVoice ? 'mic' : 'mic-outline'}
              size={20}
              color={isListeningVoice ? '#DC2626' : '#0F766E'}
            />
            <Text
              style={[
                styles.voiceOnboardingText,
                isListeningVoice && styles.voiceOnboardingTextActive,
              ]}
            >
              {isListeningVoice ? 'Listening... Speak Now' : '🎙️ Tap & Speak Name, Mobile & ID'}
            </Text>
          </TouchableOpacity>

          {/* Voice Feedback Banner */}
          {voiceNotice ? (
            <View style={styles.voiceNoticeBox}>
              <Ionicons name="information-circle-outline" size={16} color="#0F766E" />
              <Text style={styles.voiceNoticeText}>{voiceNotice}</Text>
            </View>
          ) : null}

          {/* Quick Voice Demo Chip */}
          <TouchableOpacity
            style={styles.voiceDemoChip}
            onPress={() => applyOnboardingTranscript('na peru ravi na mobile number 984 343 48 na id 412 45')}
            activeOpacity={0.7}
          >
            <Text style={styles.voiceDemoChipLabel}>Demo Voice:</Text>
            <Text style={styles.voiceDemoChipText}>
              "na peru ravi na mobile number 984 343 48 na id 412 45"
            </Text>
          </TouchableOpacity>

          {/* Field 1: Full Name */}
          <Text style={styles.fieldLabel}>Full Name</Text>
          <View
            style={[
              styles.inputBox,
              focusedField === 'name' && styles.inputBoxFocused,
            ]}
          >
            <Ionicons name="person-outline" size={18} color="#0F766E" />
            <TextInput
              style={styles.input}
              placeholder="e.g. Padma"
              placeholderTextColor="#94A3B8"
              value={fullName}
              onChangeText={setFullName}
              onFocus={() => setFocusedField('name')}
              onBlur={() => setFocusedField(null)}
            />
          </View>

          {/* Field 2: Unique ID */}
          <Text style={styles.fieldLabel}>Unique ID</Text>
          <View
            style={[
              styles.inputBox,
              focusedField === 'uid' && styles.inputBoxFocused,
            ]}
          >
            <Ionicons name="card-outline" size={18} color="#0F766E" />
            <TextInput
              style={styles.input}
              placeholder="e.g. ASHA-1042"
              placeholderTextColor="#94A3B8"
              autoCapitalize="characters"
              value={uniqueId}
              onChangeText={setUniqueId}
              onFocus={() => setFocusedField('uid')}
              onBlur={() => setFocusedField(null)}
            />
          </View>

          {/* Field 3: Mobile Number */}
          <Text style={styles.fieldLabel}>Mobile Number</Text>
          <View
            style={[
              styles.inputBox,
              focusedField === 'mobile' && styles.inputBoxFocused,
            ]}
          >
            <Ionicons name="call-outline" size={18} color="#0F766E" />
            <TextInput
              style={styles.input}
              placeholder="10-digit number"
              placeholderTextColor="#94A3B8"
              keyboardType="phone-pad"
              maxLength={10}
              value={mobileNumber}
              onChangeText={setMobileNumber}
              onFocus={() => setFocusedField('mobile')}
              onBlur={() => setFocusedField(null)}
            />
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleCreateAccount}
            disabled={isSubmitting}
            activeOpacity={0.85}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.primaryBtnText}>Create Account</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.helperBtn}
            onPress={handlePrefillDemo}
            activeOpacity={0.7}
          >
            <Text style={styles.helperText}>Prefill Demo (Padma • ASHA-1042)</Text>
          </TouchableOpacity>
        </View>
      ) : (
        /* RETURNING VISIT: 1 Input Field Only (Unique ID) */
        <View style={styles.formContainer}>
          <Text style={styles.fieldLabel}>Unique ID</Text>
          <View
            style={[
              styles.inputBox,
              focusedField === 'enteredId' && styles.inputBoxFocused,
            ]}
          >
            <Ionicons name="key-outline" size={18} color="#0F766E" />
            <TextInput
              style={styles.input}
              placeholder="Enter Unique ID (e.g. ASHA-1042)"
              placeholderTextColor="#94A3B8"
              autoCapitalize="characters"
              value={enteredId}
              onChangeText={setEnteredId}
              onFocus={() => setFocusedField('enteredId')}
              onBlur={() => setFocusedField(null)}
              onSubmitEditing={handleLogin}
            />
          </View>

          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleLogin}
            disabled={isSubmitting}
            activeOpacity={0.85}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.primaryBtnText}>Login</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.helperBtn}
            onPress={handlePrefillId}
            activeOpacity={0.7}
          >
            <Text style={styles.helperText}>
              Fill ID ({registeredHelper?.uniqueId || 'ASHA-1042'})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.helperBtn, { marginTop: 8 }]}
            onPress={resetDeviceRegistration}
            activeOpacity={0.7}
          >
            <Text style={[styles.helperText, { color: '#64748B' }]}>
              Reset Device (Switch to Create Account)
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 24,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 3,
  },
  logoRow: {
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 18,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 8,
    padding: 10,
    marginBottom: 14,
    gap: 8,
  },
  errorText: {
    fontSize: 13,
    color: '#DC2626',
    fontWeight: '500',
  },
  formContainer: {
    gap: 10,
  },
  voiceOnboardingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0FDFA',
    borderWidth: 1.5,
    borderColor: '#0F766E',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    gap: 8,
    marginBottom: 4,
  },
  voiceOnboardingBtnActive: {
    backgroundColor: '#FEF2F2',
    borderColor: '#EF4444',
  },
  voiceOnboardingText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F766E',
  },
  voiceOnboardingTextActive: {
    color: '#DC2626',
  },
  voiceNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#CCFBF1',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 6,
    marginBottom: 4,
  },
  voiceNoticeText: {
    fontSize: 12,
    color: '#0F766E',
    fontWeight: '600',
    flex: 1,
  },
  voiceDemoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 6,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  voiceDemoChipLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  voiceDemoChipText: {
    fontSize: 11,
    color: '#334155',
    fontStyle: 'italic',
    flex: 1,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 2,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
    gap: 10,
    marginBottom: 8,
  },
  inputBoxFocused: {
    borderColor: '#0F766E', // Crisp Medical Teal focus outline
    borderWidth: 1.5,
    backgroundColor: '#FFFFFF',
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  primaryBtn: {
    backgroundColor: '#0F766E',
    height: 46,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  helperBtn: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  helperText: {
    fontSize: 12,
    color: '#0F766E',
    fontWeight: '600',
  },
});
