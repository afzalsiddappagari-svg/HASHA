// Mobile (Android) Native Layout for HASHA
// Top Bar: HASHA Logo (Top-Left) + Profile Badge & Logout (Top-Right)
// Bottom Navigation Bar: 2 Clean Buttons Only (Voice & Records)

import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HashaLogo } from '../../src/components/HashaLogo';
import { useHashaStore } from '../../src/store/useHashaStore';
import { useVoiceEngine } from '../../src/hooks/useVoiceEngine.native';
import { EditProfileModal } from '../../src/components/EditProfileModal';

export default function AndroidTabsLayout() {
  const router = useRouter();
  const { registeredHelper, isLoggedIn, logout } = useHashaStore();
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);

  // Root-Level Native Continuous Voice Engine
  // Persists across Voice & Records routes without stopping or restarting
  const voiceEngine = useVoiceEngine({
    onNavigateTab: (tab) => {
      if (tab === 'records') {
        router.push('/(android)/register');
      } else if (tab === 'voice') {
        router.push('/(android)/voice');
      }
    },
  });

  const handleLogout = async () => {
    voiceEngine.stopListening();
    await logout();
    router.replace('/(android)/login');
  };

  const helperName = registeredHelper?.fullName || 'Padma';
  const helperId = registeredHelper?.uniqueId || 'ASHA-1042';

  return (
    <SafeAreaView style={styles.safeContainer} edges={['top', 'left', 'right']}>
      {/* Top App Bar */}
      <View style={styles.topAppBar}>
        {/* Top-Left Corner: HASHA custom SVG Logo + HASHA text only */}
        <View style={styles.logoGroup}>
          <HashaLogo size={32} variant="horizontal" showTagline={false} />
        </View>

        {/* Top-Right Corner: Compact Profile Badge (Padma • ASHA-1042) -> Opens Edit Profile */}
        {isLoggedIn && (
          <TouchableOpacity
            style={styles.profileBadge}
            onPress={() => setIsEditProfileOpen(true)}
            activeOpacity={0.8}
            accessibilityLabel="Edit Profile"
          >
            <Text style={styles.profileText} numberOfLines={1}>
              {helperName} • {helperId}
            </Text>
            <Ionicons name="settings-outline" size={14} color="#D84B78" />
          </TouchableOpacity>
        )}
      </View>

      <EditProfileModal
        visible={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        onLogout={handleLogout}
      />

      {/* Bottom Navigation Bar: 2 Clean Buttons Only (Voice & Records) */}
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: '#D84B78',
          tabBarInactiveTintColor: '#7A5C67',
          tabBarStyle: styles.bottomTabBar,
          tabBarLabelStyle: styles.tabBarLabel,
        }}
      >
        <Tabs.Screen
          name="voice"
          options={{
            title: 'Voice',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="mic" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="register"
          options={{
            title: 'Records',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="document-text" size={size} color={color} />
            ),
          }}
        />
        {/* Hidden login and export tab screens */}
        <Tabs.Screen
          name="login"
          options={{
            href: null,
            tabBarStyle: { display: 'none' },
          }}
        />
        <Tabs.Screen
          name="export"
          options={{
            href: null,
          }}
        />
      </Tabs>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: '#FFF8FA',
  },
  topAppBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3DCE3',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  logoGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FDECF1',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F3DCE3',
    paddingVertical: 5,
    paddingHorizontal: 10,
    gap: 8,
  },
  profileText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2D1B22',
  },
  logoutBtn: {
    padding: 2,
  },
  bottomTabBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F3DCE3',
    height: 60,
    paddingBottom: 8,
    paddingTop: 6,
  },
  tabBarLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
});
