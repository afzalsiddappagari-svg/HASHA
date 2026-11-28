// Web Workspace for HASHA
// Fixed 240px Clinical Sidebar (Logo + 2 Nav Buttons + Profile/Logout) + Main Viewport

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useRouter, Redirect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useHashaStore } from '../../src/store/useHashaStore';
import { HashaLogo } from '../../src/components/HashaLogo';
import { VoiceStudioView } from '../../src/components/VoiceStudioView';
import { RecordsTableView } from '../../src/components/RecordsTableView';

export default function WebWorkspace() {
  const router = useRouter();
  const { isLoggedIn, isLoaded, registeredWorker, activeTab, setActiveTab, logout } = useHashaStore();

  if (isLoaded && !isLoggedIn) {
    return <Redirect href="/web-login" />;
  }

  const handleLogout = async () => {
    await logout();
    router.replace('/web-login');
  };

  const workerName = registeredWorker?.fullName || 'Padma';
  const workerId = registeredWorker?.uniqueId || 'ASHA-1042';

  return (
    <View style={styles.shell}>
      {/* 240px Fixed Clinical Left Sidebar */}
      <View style={styles.sidebar}>
        {/* Top-Left: HASHA Logo + Text only (No ward/subtitle clutter) */}
        <View style={styles.sidebarTop}>
          <HashaLogo size={38} variant="horizontal" showTagline={false} />
        </View>

        {/* Middle Navigation: 2 Clean Buttons Only (Voice & Records) */}
        <View style={styles.sidebarNav}>
          <TouchableOpacity
            style={[styles.navBtn, activeTab === 'voice' && styles.navBtnActive]}
            onPress={() => setActiveTab('voice')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="mic"
              size={20}
              color={activeTab === 'voice' ? '#FFFFFF' : '#0F766E'}
            />
            <Text style={[styles.navBtnText, activeTab === 'voice' && styles.navBtnTextActive]}>
              Voice
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navBtn, activeTab === 'records' && styles.navBtnActive]}
            onPress={() => setActiveTab('records')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="document-text"
              size={20}
              color={activeTab === 'records' ? '#FFFFFF' : '#0F766E'}
            />
            <Text style={[styles.navBtnText, activeTab === 'records' && styles.navBtnTextActive]}>
              Records
            </Text>
          </TouchableOpacity>
        </View>

        {/* Bottom-Left: Compact Profile Card (Name • ID) + Logout Button */}
        <View style={styles.sidebarBottom}>
          <View style={styles.profileCard}>
            <View style={styles.profileAvatar}>
              <Ionicons name="person" size={16} color="#0F766E" />
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName} numberOfLines={1}>
                {workerName}
              </Text>
              <Text style={styles.profileId} numberOfLines={1}>
                {workerId}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.logoutBtn}
              onPress={handleLogout}
              accessibilityLabel="Logout"
            >
              <Ionicons name="log-out-outline" size={18} color="#DC2626" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Main Viewport Content Area */}
      <ScrollView style={styles.mainContent} contentContainerStyle={styles.mainContainer}>
        {activeTab === 'voice' ? <VoiceStudioView /> : <RecordsTableView />}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    flexDirection: 'row',
    height: '100vh' as any,
    backgroundColor: '#F8FAFC',
    overflow: 'hidden',
  },
  sidebar: {
    width: 240,
    backgroundColor: '#FFFFFF',
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
    flexDirection: 'column',
    justifyContent: 'space-between',
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  sidebarTop: {
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  sidebarNav: {
    flex: 1,
    paddingTop: 24,
    gap: 8,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  navBtnActive: {
    backgroundColor: '#0F766E',
    borderColor: '#0F766E',
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  navBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
  },
  navBtnTextActive: {
    color: '#FFFFFF',
  },
  sidebarBottom: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  profileAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  profileId: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  logoutBtn: {
    padding: 6,
    borderRadius: 6,
  },
  mainContent: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  mainContainer: {
    padding: 28,
  },
});
