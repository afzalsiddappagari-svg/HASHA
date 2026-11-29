// Responsive Workspace for HASHA
// Desktop: 240px Clinical Left Sidebar + Main Viewport
// Mobile: Top App Bar (Logo + Profile) + Content + Bottom Navigation Bar (Voice & Records)

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, useWindowDimensions } from 'react-native';
import { useRouter, Redirect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useHashaStore } from '../../src/store/useHashaStore';
import { HashaLogo } from '../../src/components/HashaLogo';
import { VoiceStudioView } from '../../src/components/VoiceStudioView';
import { RecordsTableView } from '../../src/components/RecordsTableView';
import { useVoiceEngine } from '../../src/hooks/useVoiceEngine.web';

export default function WebWorkspace() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  const { isLoggedIn, isLoaded, registeredHelper, activeTab, setActiveTab, logout } = useHashaStore();

  // Root-Level Persistent Voice Engine on Web
  const { needsGestureWake, handleWakeTap } = useVoiceEngine({
    onNavigateTab: (tab) => setActiveTab(tab),
  });

  if (isLoaded && !isLoggedIn) {
    return <Redirect href="/web-login" />;
  }

  const handleLogout = async () => {
    await logout();
    router.replace('/web-login');
  };

  const helperName = registeredHelper?.fullName || 'Padma';
  const helperId = registeredHelper?.uniqueId || 'ASHA-1042';

  if (isMobile) {
    // MOBILE VIEWPORT LAYOUT:
    // Top App Bar (Logo + Profile/Logout)
    // Active Content Viewport
    // Bottom Navigation Bar (2 Buttons: Voice & Records)
    return (
      <View style={styles.mobileShell}>
        {/* Top App Bar */}
        <View style={styles.mobileTopBar}>
          <View style={styles.mobileLogoGroup}>
            <HashaLogo size={32} variant="horizontal" showTagline={false} />
          </View>
          <View style={styles.mobileProfileBadge}>
            <Text style={styles.mobileProfileText} numberOfLines={1}>
              {helperName} • {helperId}
            </Text>
            <TouchableOpacity
              onPress={handleLogout}
              style={styles.logoutBtn}
              accessibilityLabel="Logout"
            >
              <Ionicons name="log-out-outline" size={18} color="#DC2626" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Middle Content View */}
        <ScrollView style={styles.mobileContent} contentContainerStyle={styles.mobileContentContainer}>
          {activeTab === 'voice' ? <VoiceStudioView /> : <RecordsTableView />}
        </ScrollView>

        {/* Bottom Navigation Bar (2 Clean Buttons Only: Voice & Records) */}
        <View style={styles.mobileBottomNav}>
          <TouchableOpacity
            style={[styles.mobileNavBtn, activeTab === 'voice' && styles.mobileNavBtnActive]}
            onPress={() => setActiveTab('voice')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="mic"
              size={22}
              color={activeTab === 'voice' ? '#0F766E' : '#64748B'}
            />
            <Text style={[styles.mobileNavLabel, activeTab === 'voice' && styles.mobileNavLabelActive]}>
              Voice
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.mobileNavBtn, activeTab === 'records' && styles.mobileNavBtnActive]}
            onPress={() => setActiveTab('records')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="document-text"
              size={22}
              color={activeTab === 'records' ? '#0F766E' : '#64748B'}
            />
            <Text style={[styles.mobileNavLabel, activeTab === 'records' && styles.mobileNavLabelActive]}>
              Records
            </Text>
          </TouchableOpacity>
        </View>

        {needsGestureWake && (
          <TouchableOpacity
            style={styles.wakeOverlay}
            onPress={handleWakeTap}
            activeOpacity={0.9}
          >
            <View style={styles.wakeCard}>
              <Ionicons name="mic-circle" size={54} color="#0F766E" />
              <Text style={styles.wakeTitle}>Tap to Activate Hands-Free Voice</Text>
              <Text style={styles.wakeSub}>
                Browser security requires a single tap to enable continuous microphone access
              </Text>
            </View>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  // DESKTOP VIEWPORT LAYOUT (Fixed 240px Clinical Left Sidebar)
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
                {helperName}
              </Text>
              <Text style={styles.profileId} numberOfLines={1}>
                {helperId}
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

      {needsGestureWake && (
        <TouchableOpacity
          style={styles.wakeOverlay}
          onPress={handleWakeTap}
          activeOpacity={0.9}
        >
          <View style={styles.wakeCard}>
            <Ionicons name="mic-circle" size={54} color="#0F766E" />
            <Text style={styles.wakeTitle}>Tap to Activate Hands-Free Voice</Text>
            <Text style={styles.wakeSub}>
              Browser security requires a single tap to enable continuous microphone access
            </Text>
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wakeOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    padding: 20,
  },
  wakeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
    maxWidth: 380,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 10,
    gap: 10,
  },
  wakeTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },
  wakeSub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  // Desktop Styles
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

  // Mobile Styles
  mobileShell: {
    flex: 1,
    flexDirection: 'column',
    height: '100vh' as any,
    backgroundColor: '#F8FAFC',
  },
  mobileTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  mobileLogoGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mobileProfileBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 4,
    paddingHorizontal: 8,
    gap: 6,
  },
  mobileProfileText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  mobileContent: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  mobileContentContainer: {
    padding: 16,
    paddingBottom: 24,
  },
  mobileBottomNav: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    height: 62,
    paddingBottom: 6,
    paddingTop: 6,
  },
  mobileNavBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  mobileNavBtnActive: {
    // Active styling
  },
  mobileNavLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  mobileNavLabelActive: {
    fontWeight: '700',
    color: '#0F766E',
  },
});
