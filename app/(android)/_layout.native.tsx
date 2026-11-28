import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HashaLogo } from '../../src/components/HashaLogo';
import { useHashaStore } from '../../src/store/useHashaStore';

export default function AndroidTabsLayout() {
  const router = useRouter();
  const {
    worker,
    respectfulWorkerName,
    isLoggedIn,
    logout,
    visits,
    highRiskCount,
    speechMuted,
    toggleSpeechMute,
  } = useHashaStore();

  const handleLogout = async () => {
    await logout();
    router.replace('/(android)/login');
  };

  return (
    <SafeAreaView style={styles.safeContainer} edges={['top', 'left', 'right']}>
      {/* Top Clinical Header Bar for Android */}
      <View style={styles.headerBar}>
        <View style={styles.brandGroup}>
          <HashaLogo size={32} variant="horizontal" showTagline={false} />
        </View>

        {isLoggedIn && worker && (
          <View style={styles.workerBadgeGroup}>
            {/* Speaker Toggle */}
            <TouchableOpacity
              onPress={toggleSpeechMute}
              style={[styles.speakerBtn, speechMuted && styles.speakerBtnMuted]}
              activeOpacity={0.7}
            >
              <Ionicons
                name={speechMuted ? 'volume-mute' : 'volume-high'}
                size={16}
                color={speechMuted ? '#94A3B8' : '#0F766E'}
              />
            </TouchableOpacity>

            <View style={styles.badge}>
              <Text style={styles.badgeText} numberOfLines={1}>
                👩‍⚕️ {respectfulWorkerName} • {worker.ward}
              </Text>
            </View>

            <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn} activeOpacity={0.7}>
              <Ionicons name="people-outline" size={17} color="#64748B" />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Native Bottom Tab Navigator */}
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: styles.tabBar,
          tabBarActiveTintColor: '#0F766E',
          tabBarInactiveTintColor: '#94A3B8',
          tabBarLabelStyle: styles.tabLabel,
        }}
      >
        <Tabs.Screen
          name="voice"
          options={{
            title: 'Voice Studio',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="mic-circle" size={size + 2} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="register"
          options={{
            title: 'Register',
            tabBarBadge: visits.length > 0 ? visits.length : undefined,
            tabBarBadgeStyle: { backgroundColor: '#0F766E', fontSize: 10 },
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="grid" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="export"
          options={{
            title: 'Govt Excel',
            tabBarBadge: highRiskCount > 0 ? `${highRiskCount} Alert` : undefined,
            tabBarBadgeStyle: { backgroundColor: '#DC2626', fontSize: 9 },
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="download" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="login"
          options={{
            href: null, // Hidden from bottom tabs
          }}
        />
      </Tabs>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  headerBar: {
    height: 54,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  workerBadgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  speakerBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#CCFBF1',
  },
  speakerBtnMuted: {
    backgroundColor: '#F1F5F9',
  },
  badge: {
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    marginRight: 8,
    maxWidth: 190,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F766E',
  },
  logoutBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  tabBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    height: 64,
    paddingBottom: 8,
    paddingTop: 6,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
});
