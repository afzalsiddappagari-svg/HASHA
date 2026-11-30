// Single-Helper Device-Locked Authentication Card for HASHA
// 3 Clean Fields (No Language Dropdown) • Warm Rose Berry (#D84B78) Focus Ring (Zero Orange Outline)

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
import { useHashaStore, SUPPORTED_LANGUAGES } from '../store/useHashaStore';
import { HashaLogo } from './HashaLogo';
import { parseOnboardingSpeech } from '../engine/voiceParser';
import { speakOnboardingWelcome } from '../engine/femaleVoiceEngine';

interface SingleHelperAuthCardProps {
  onSuccess: () => void;
}

export const SingleHelperAuthCard: React.FC<SingleHelperAuthCardProps> = ({ onSuccess }) => {
  const { isRegistered, registeredHelper, registerHelper, loginWithId, resetDeviceRegistration } = useHashaStore();

  // Create Account State
  const [fullName, setFullName] = useState('');
  const [uniqueId, setUniqueId] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [selectedLang, setSelectedLang] = useState<string>('te-IN');
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);

  // Returning Login State (1 Field)
  const [enteredId, setEnteredId] = useState('');

  // Voice Onboarding State
  const [detectedLang, setDetectedLang] = useState('Telugu');
  const [bcp47, setBcp47] = useState('te-IN');
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState('');
  const recognitionRef = useRef<any>(null);

  // Focus tracking for Rose outline (Zero Orange)
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Injects CSS on Web to strip any default browser orange/amber focus rings
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const styleId = 'hasha-rose-focus-reset';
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
    if (res.bcp47) {
      setBcp47(res.bcp47);
      setSelectedLang(res.bcp47);
    }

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
    const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === selectedLang) || SUPPORTED_LANGUAGES[0];
    const success = await registerHelper({
      fullName,
      preferredLang: selectedLang,
      primaryLang: selectedLang,
      uniqueId,
      mobileNumber,
    });
    setIsSubmitting(false);

    if (success) {
      speakOnboardingWelcome(fullName, langObj.name, selectedLang);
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
          <Ionicons name="alert-circle" size={16} color="#BE123C" />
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
              color={isListeningVoice ? '#BE123C' : '#D84B78'}
            />
            <Text
              style={[
                styles.voiceOnboardingText,
                isListeningVoice && styles.voiceOnboardingTextActive,
              ]}
            >
              {isListeningVoice ? 'Listening... Speak Now' : 'Tap & Speak Name, Mobile & ID'}
            </Text>
          </TouchableOpacity>

          {/* Voice Feedback Banner */}
          {voiceNotice ? (
            <View style={styles.voiceNoticeBox}>
              <Ionicons name="information-circle-outline" size={16} color="#D84B78" />
              <Text style={styles.voiceNoticeText}>{voiceNotice}</Text>
            </View>
          ) : null}

          {/* Field 1: Full Name */}
          <Text style={styles.fieldLabel}>Full Name</Text>
          <View
            style={[
              styles.inputBox,
              focusedField === 'name' && styles.inputBoxFocused,
            ]}
          >
            <Ionicons name="person-outline" size={18} color="#D84B78" />
            <TextInput
              style={styles.input}
              placeholder="e.g. Padma"
              placeholderTextColor="#A88B97"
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
            <Ionicons name="card-outline" size={18} color="#D84B78" />
            <TextInput
              style={styles.input}
              placeholder="e.g. ASHA-1042"
              placeholderTextColor="#A88B97"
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
            <Ionicons name="call-outline" size={18} color="#D84B78" />
            <TextInput
              style={styles.input}
              placeholder="10-digit number"
              placeholderTextColor="#A88B97"
              keyboardType="phone-pad"
              maxLength={10}
              value={mobileNumber}
              onChangeText={setMobileNumber}
              onFocus={() => setFocusedField('mobile')}
              onBlur={() => setFocusedField(null)}
            />
          </View>

          {/* Field 4: Preferred Language Dropdown */}
          <Text style={styles.fieldLabel}>Preferred Language</Text>
          <View style={styles.dropdownContainer}>
            <TouchableOpacity
              style={[
                styles.dropdownTrigger,
                isLangDropdownOpen && styles.dropdownTriggerActive,
              ]}
              onPress={() => setIsLangDropdownOpen(!isLangDropdownOpen)}
              activeOpacity={0.8}
            >
              <View style={styles.dropdownLeft}>
                <Ionicons name="language-outline" size={18} color="#D84B78" />
                <Text style={styles.dropdownSelectedText}>
                  {SUPPORTED_LANGUAGES.find((l) => l.code === selectedLang)?.label || 'Telugu (తెలుగు)'}
                </Text>
              </View>
              <Ionicons
                name={isLangDropdownOpen ? 'chevron-up' : 'chevron-down'}
                size={18}
                color="#7A5C67"
              />
            </TouchableOpacity>

            {isLangDropdownOpen && (
              <View style={styles.dropdownMenu}>
                {SUPPORTED_LANGUAGES.map((lang) => {
                  const isSelected = selectedLang === lang.code;
                  return (
                    <TouchableOpacity
                      key={lang.code}
                      style={[
                        styles.dropdownItem,
                        isSelected && styles.dropdownItemSelected,
                      ]}
                      onPress={() => {
                        setSelectedLang(lang.code);
                        setDetectedLang(lang.name);
                        setBcp47(lang.code);
                        setIsLangDropdownOpen(false);
                      }}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.dropdownItemText,
                          isSelected && styles.dropdownItemTextSelected,
                        ]}
                      >
                        {lang.label}
                      </Text>
                      {isSelected && (
                        <Ionicons name="checkmark-circle" size={16} color="#D84B78" />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleCreateAccount}
            disabled={isSubmitting}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Submit Create Account"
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
            <Ionicons name="key-outline" size={18} color="#D84B78" />
            <TextInput
              style={styles.input}
              placeholder="Enter Unique ID (e.g. ASHA-1042)"
              placeholderTextColor="#A88B97"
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
            <Text style={[styles.helperText, { color: '#7A5C67' }]}>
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
    borderColor: '#F3DCE3',
    padding: 24,
    shadowColor: '#2D1B22',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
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
    color: '#2D1B22',
    textAlign: 'center',
    marginBottom: 18,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFE4E6',
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: 8,
    padding: 10,
    marginBottom: 14,
    gap: 8,
  },
  errorText: {
    fontSize: 13,
    color: '#BE123C',
    fontWeight: '500',
  },
  formContainer: {
    gap: 10,
  },
  voiceOnboardingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FDECF1',
    borderWidth: 1.5,
    borderColor: '#D84B78',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    gap: 8,
    marginBottom: 4,
  },
  voiceOnboardingBtnActive: {
    backgroundColor: '#FFE4E6',
    borderColor: '#BE123C',
  },
  voiceOnboardingText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#D84B78',
  },
  voiceOnboardingTextActive: {
    color: '#BE123C',
  },
  voiceNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FDECF1',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 6,
    marginBottom: 4,
  },
  voiceNoticeText: {
    fontSize: 12,
    color: '#D84B78',
    fontWeight: '600',
    flex: 1,
  },
  dropdownContainer: {
    marginBottom: 8,
    zIndex: 100,
    position: 'relative',
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF8FA',
    borderWidth: 1,
    borderColor: '#F3DCE3',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
  },
  dropdownTriggerActive: {
    borderColor: '#D84B78',
    borderWidth: 1.5,
    backgroundColor: '#FFFFFF',
  },
  dropdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dropdownSelectedText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2D1B22',
  },
  dropdownMenu: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3DCE3',
    borderRadius: 10,
    marginTop: 6,
    overflow: 'hidden',
    shadowColor: '#2D1B22',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 6,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#FFF0F4',
  },
  dropdownItemSelected: {
    backgroundColor: '#FDECF1',
  },
  dropdownItemText: {
    fontSize: 13,
    color: '#2D1B22',
    fontWeight: '500',
  },
  dropdownItemTextSelected: {
    color: '#D84B78',
    fontWeight: '700',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2D1B22',
    marginBottom: 2,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8FA',
    borderWidth: 1,
    borderColor: '#F3DCE3',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
    gap: 10,
    marginBottom: 8,
  },
  inputBoxFocused: {
    borderColor: '#D84B78', // Crisp Warm Rose Berry focus outline
    borderWidth: 1.5,
    backgroundColor: '#FFFFFF',
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: '#2D1B22',
  },
  primaryBtn: {
    backgroundColor: '#D84B78',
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
    color: '#D84B78',
    fontWeight: '600',
  },
});
