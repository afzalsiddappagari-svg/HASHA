// Single-Worker Device-Locked Authentication Card for HASHA
// Zero Clutter • 4 Fields for Account Creation • 1 Field for Returning Login

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useHashaStore } from '../store/useHashaStore';
import { HashaLogo } from './HashaLogo';
import { ALL_INDIAN_LANGUAGES } from '../engine/honorificSpeaker';

interface SingleWorkerAuthCardProps {
  onSuccess: () => void;
}

export const SingleWorkerAuthCard: React.FC<SingleWorkerAuthCardProps> = ({ onSuccess }) => {
  const { isRegistered, registeredWorker, registerWorker, loginWithId } = useHashaStore();

  // Create Account State (4 Fields)
  const [fullName, setFullName] = useState('');
  const [preferredLang, setPreferredLang] = useState('Telugu');
  const [uniqueId, setUniqueId] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');

  // Returning Login State (1 Field)
  const [enteredId, setEnteredId] = useState('');

  // UI state
  const [showLangPicker, setShowLangPicker] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 1. Handle Create Account (Only shown on fresh device)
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
    if (!mobileNumber.trim() || mobileNumber.replace(/\D/g, '').length < 10) {
      setErrorMsg('Enter 10-Digit Mobile Number');
      return;
    }

    setIsSubmitting(true);
    const success = await registerWorker({
      fullName,
      preferredLang,
      uniqueId,
      mobileNumber,
    });
    setIsSubmitting(false);

    if (success) {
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

  // Quick Demo Prefill for evaluators
  const handlePrefillDemo = () => {
    setFullName('Padma');
    setPreferredLang('Telugu');
    setUniqueId('ASHA-1042');
    setMobileNumber('9876543210');
  };

  // Quick Prefill ID on Login
  const handlePrefillId = () => {
    if (registeredWorker) {
      setEnteredId(registeredWorker.uniqueId);
    }
  };

  return (
    <View style={styles.card}>
      {/* Centered HASHA Logo (Clean, No Taglines) */}
      <View style={styles.logoRow}>
        <HashaLogo size={52} variant="vertical" showTagline={false} />
      </View>

      {/* Screen Title */}
      <Text style={styles.cardTitle}>
        {isRegistered ? 'Worker Login' : 'Create Account'}
      </Text>

      {errorMsg ? (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle" size={16} color="#DC2626" />
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : null}

      {!isRegistered ? (
        /* FIRST-TIME OPEN: Create Account Screen (4 Clean Fields) */
        <View style={styles.formContainer}>
          {/* Field 1: Full Name */}
          <Text style={styles.fieldLabel}>Full Name</Text>
          <View style={styles.inputBox}>
            <Ionicons name="person-outline" size={18} color="#0F766E" />
            <TextInput
              style={styles.input}
              placeholder="e.g. Padma"
              placeholderTextColor="#94A3B8"
              value={fullName}
              onChangeText={setFullName}
            />
          </View>

          {/* Field 2: Preferred Language Dropdown (22 Languages + English) */}
          <Text style={styles.fieldLabel}>Preferred Language</Text>
          <TouchableOpacity
            style={styles.dropdownBtn}
            onPress={() => setShowLangPicker(!showLangPicker)}
            activeOpacity={0.8}
          >
            <View style={styles.dropdownLeft}>
              <Ionicons name="language-outline" size={18} color="#0F766E" />
              <Text style={styles.dropdownValue}>{preferredLang}</Text>
            </View>
            <Ionicons
              name={showLangPicker ? 'chevron-up' : 'chevron-down'}
              size={18}
              color="#64748B"
            />
          </TouchableOpacity>

          {showLangPicker && (
            <View style={styles.langListContainer}>
              {ALL_INDIAN_LANGUAGES.map((lang) => (
                <TouchableOpacity
                  key={lang.code}
                  style={[
                    styles.langItem,
                    preferredLang === lang.label && styles.langItemActive,
                  ]}
                  onPress={() => {
                    setPreferredLang(lang.label);
                    setShowLangPicker(false);
                  }}
                >
                  <Text
                    style={[
                      styles.langItemText,
                      preferredLang === lang.label && styles.langItemTextActive,
                    ]}
                  >
                    {lang.label} ({lang.nativeLabel})
                  </Text>
                  {preferredLang === lang.label && (
                    <Ionicons name="checkmark" size={16} color="#0F766E" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Field 3: Unique ID */}
          <Text style={styles.fieldLabel}>Unique ID</Text>
          <View style={styles.inputBox}>
            <Ionicons name="card-outline" size={18} color="#0F766E" />
            <TextInput
              style={styles.input}
              placeholder="e.g. ASHA-1042"
              placeholderTextColor="#94A3B8"
              autoCapitalize="characters"
              value={uniqueId}
              onChangeText={setUniqueId}
            />
          </View>

          {/* Field 4: Mobile Number */}
          <Text style={styles.fieldLabel}>Mobile Number</Text>
          <View style={styles.inputBox}>
            <Ionicons name="call-outline" size={18} color="#0F766E" />
            <TextInput
              style={styles.input}
              placeholder="10-digit number"
              placeholderTextColor="#94A3B8"
              keyboardType="phone-pad"
              maxLength={10}
              value={mobileNumber}
              onChangeText={setMobileNumber}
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

          {/* Instant Demo Fill Helper */}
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
          <View style={styles.inputBox}>
            <Ionicons name="key-outline" size={18} color="#0F766E" />
            <TextInput
              style={styles.input}
              placeholder="Enter Unique ID (e.g. ASHA-1042)"
              placeholderTextColor="#94A3B8"
              autoCapitalize="characters"
              value={enteredId}
              onChangeText={setEnteredId}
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

          {/* Quick Prefill ID Helper */}
          <TouchableOpacity
            style={styles.helperBtn}
            onPress={handlePrefillId}
            activeOpacity={0.7}
          >
            <Text style={styles.helperText}>
              Fill ID ({registeredWorker?.uniqueId || 'ASHA-1042'})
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
  input: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  dropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
    marginBottom: 8,
  },
  dropdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dropdownValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  langListContainer: {
    maxHeight: 180,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    marginBottom: 8,
    overflow: 'scroll' as any,
  },
  langItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  langItemActive: {
    backgroundColor: '#F0FDFA',
  },
  langItemText: {
    fontSize: 13,
    color: '#334155',
  },
  langItemTextActive: {
    fontWeight: '700',
    color: '#0F766E',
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
