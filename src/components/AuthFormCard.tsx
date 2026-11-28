import React, { useState } from 'react';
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
import { HashaLogo } from './HashaLogo';
import { useHashaStore } from '../store/useHashaStore';

interface AuthFormCardProps {
  onSuccess?: () => void;
}

export const AuthFormCard: React.FC<AuthFormCardProps> = ({ onSuccess }) => {
  const { login, registerWorker, demoLogin } = useHashaStore();

  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Sign In State
  const [signInId, setSignInId] = useState('ASHA-1042');
  const [signInPin, setSignInPin] = useState('1042');

  // Sign Up State
  const [regName, setRegName] = useState('');
  const [regId, setRegId] = useState('');
  const [regWard, setRegWard] = useState('Ward 4');
  const [regPhc, setRegPhc] = useState('Rural PHC');
  const [regPin, setRegPin] = useState('');

  const handleSignIn = async () => {
    setErrorMessage('');
    if (!signInId.trim() || !signInPin.trim()) {
      setErrorMessage('Please enter both ASHA Worker ID/Mobile and 4-Digit PIN.');
      return;
    }
    setLoading(true);
    try {
      const ok = await login(signInId.trim(), signInPin.trim());
      if (ok && onSuccess) {
        onSuccess();
      }
    } catch {
      setErrorMessage('Sign in failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    setErrorMessage('');
    if (!regName.trim() || !regId.trim() || !regPin.trim()) {
      setErrorMessage('Please enter Full Name, ASHA ID, and 4-Digit PIN.');
      return;
    }
    setLoading(true);
    try {
      const ok = await registerWorker(
        regName.trim(),
        regId.trim(),
        regWard.trim(),
        regPhc.trim(),
        regPin.trim()
      );
      if (ok && onSuccess) {
        onSuccess();
      }
    } catch {
      setErrorMessage('Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setLoading(true);
    try {
      await demoLogin();
      if (onSuccess) {
        onSuccess();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.card}>
      {/* Top Clinical Header & SVG Logo */}
      <View style={styles.header}>
        <HashaLogo size={56} variant="vertical" showTagline={false} />
        <Text style={styles.tagline}>
          Health Assistant for Social Health Activists
        </Text>
        <Text style={styles.subTagline}>
          Voice-First Community Healthcare Field Register
        </Text>
      </View>

      {/* Tabs: Sign In / Registration */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'signin' && styles.tabActive]}
          onPress={() => {
            setActiveTab('signin');
            setErrorMessage('');
          }}
          activeOpacity={0.8}
        >
          <Ionicons
            name="log-in-outline"
            size={18}
            color={activeTab === 'signin' ? '#0F766E' : '#64748B'}
            style={styles.tabIcon}
          />
          <Text
            style={[styles.tabText, activeTab === 'signin' && styles.tabTextActive]}
          >
            Sign In
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'signup' && styles.tabActive]}
          onPress={() => {
            setActiveTab('signup');
            setErrorMessage('');
          }}
          activeOpacity={0.8}
        >
          <Ionicons
            name="person-add-outline"
            size={18}
            color={activeTab === 'signup' ? '#0F766E' : '#64748B'}
            style={styles.tabIcon}
          />
          <Text
            style={[styles.tabText, activeTab === 'signup' && styles.tabTextActive]}
          >
            New ASHA Register
          </Text>
        </TouchableOpacity>
      </View>

      {/* Error Alert */}
      {!!errorMessage && (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle" size={16} color="#DC2626" />
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      )}

      {/* Form Fields */}
      {activeTab === 'signin' ? (
        <View style={styles.form}>
          <Text style={styles.fieldLabel}>ASHA Worker ID or Mobile Number</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="card-outline" size={20} color="#94A3B8" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={signInId}
              onChangeText={setSignInId}
              placeholder="e.g. ASHA-1042 or 9876543210"
              placeholderTextColor="#94A3B8"
              autoCapitalize="characters"
            />
          </View>

          <Text style={styles.fieldLabel}>4-Digit Security PIN</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="keypad-outline" size={20} color="#94A3B8" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={signInPin}
              onChangeText={setSignInPin}
              placeholder="••••"
              placeholderTextColor="#94A3B8"
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleSignIn}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.primaryButtonText}>Access Field Register</Text>
                <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 6 }} />
              </>
            )}
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.form}>
          <Text style={styles.fieldLabel}>Full Name</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="person-outline" size={20} color="#94A3B8" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={regName}
              onChangeText={setRegName}
              placeholder="e.g. Padma Rani"
              placeholderTextColor="#94A3B8"
            />
          </View>

          <Text style={styles.fieldLabel}>ASHA ID / Mobile Number</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="call-outline" size={20} color="#94A3B8" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={regId}
              onChangeText={setRegId}
              placeholder="e.g. ASHA-2089 or Mobile"
              placeholderTextColor="#94A3B8"
            />
          </View>

          <View style={styles.splitRow}>
            <View style={{ flex: 1, marginRight: 6 }}>
              <Text style={styles.fieldLabel}>Ward / Village</Text>
              <TextInput
                style={styles.splitInput}
                value={regWard}
                onChangeText={setRegWard}
                placeholder="Ward 4"
                placeholderTextColor="#94A3B8"
              />
            </View>
            <View style={{ flex: 1, marginLeft: 6 }}>
              <Text style={styles.fieldLabel}>PHC Centre</Text>
              <TextInput
                style={styles.splitInput}
                value={regPhc}
                onChangeText={setRegPhc}
                placeholder="Rural PHC"
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>

          <Text style={styles.fieldLabel}>Create 4-Digit PIN</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="lock-closed-outline" size={20} color="#94A3B8" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={regPin}
              onChangeText={setRegPin}
              placeholder="4-digit PIN"
              placeholderTextColor="#94A3B8"
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleRegister}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.primaryButtonText}>Complete Registration</Text>
                <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" style={{ marginLeft: 6 }} />
              </>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Divider */}
      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>QUICK EVALUATION</Text>
        <View style={styles.dividerLine} />
      </View>

      {/* 1-Click Demo Login Button for Judges */}
      <TouchableOpacity
        style={styles.demoButton}
        onPress={handleDemoLogin}
        disabled={loading}
        activeOpacity={0.85}
      >
        <Ionicons name="flash" size={18} color="#047857" style={{ marginRight: 6 }} />
        <Text style={styles.demoButtonText}>
          ⚡ 1-Click Demo Login (Padma Rani • Ward 4)
        </Text>
      </TouchableOpacity>

      {/* Offline / LocalStorage Security Note */}
      <Text style={styles.securityNote}>
        🔒 100% Client-Side Persistence • No API Keys Required • Outdoor-Ready
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 24,
    width: '100%',
    maxWidth: 440,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  tagline: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F766E',
    marginTop: 8,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  subTagline: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    textAlign: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
    marginBottom: 18,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 9,
  },
  tabActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  tabIcon: {
    marginRight: 6,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  tabTextActive: {
    color: '#0F766E',
    fontWeight: '700',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 14,
  },
  errorText: {
    fontSize: 12,
    color: '#DC2626',
    marginLeft: 6,
    flex: 1,
  },
  form: {
    marginBottom: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    paddingVertical: Platform.OS === 'web' ? 10 : 8,
    fontSize: 14,
    color: '#0F172A',
  },
  splitRow: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  splitInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'web' ? 10 : 8,
    fontSize: 13,
    color: '#0F172A',
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0F766E',
    borderRadius: 12,
    paddingVertical: 13,
    marginTop: 6,
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  dividerText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    paddingHorizontal: 8,
    letterSpacing: 0.5,
  },
  demoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1.5,
    borderColor: '#A7F3D0',
    borderRadius: 12,
    paddingVertical: 11,
    marginBottom: 12,
  },
  demoButtonText: {
    color: '#065F46',
    fontSize: 13,
    fontWeight: '700',
  },
  securityNote: {
    fontSize: 10,
    color: '#94A3B8',
    textAlign: 'center',
  },
});
