// Strict Mobile App UI Workspace for HASHA (Web & Universal)
// Top App Bar: HASHA Logo (Left) + Helper Profile Pill (Right)
// Middle Viewport: Scrollable Voice Studio or Records Register
// Bottom Navigation Bar: Mobile Tab Bar (Voice & Records)

import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useRouter, Redirect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useHashaStore } from '../../src/store/useHashaStore';
import { HashaLogo } from '../../src/components/HashaLogo';
import { VoiceStudioView } from '../../src/components/VoiceStudioView';
import { RecordsTableView } from '../../src/components/RecordsTableView';
import { EditProfileModal } from '../../src/components/EditProfileModal';
import { useVoiceEngine } from '../../src/hooks/useVoiceEngine.web';

export default function WebWorkspace() {
  const router = useRouter();

  const { isLoggedIn, isLoaded, registeredHelper, activeTab, setActiveTab, logout } = useHashaStore();
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);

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

  return (
    <View style={styles.webCanvas}>
      {/* Strict Mobile App Container (Edge-to-edge on phones, centered mobile frame on desktop) */}
      <View style={styles.mobileShell}>
        {/* Top App Bar (Mobile Header) */}
        <View style={styles.mobileTopBar}>
          <View style={styles.mobileLogoGroup}>
            <HashaLogo size={32} variant="horizontal" showTagline={false} />
          </View>
          <TouchableOpacity
            style={styles.avatarButton}
            onPress={() => setIsEditProfileOpen(true)}
            activeOpacity={0.8}
            accessibilityLabel="Edit Profile"
          >
            <View style={styles.avatarCircle}>
              <Ionicons name="person" size={20} color="#D84B78" />
            </View>
          </TouchableOpacity>
        </View>

        {/* Scrollable Middle Viewport */}
        <ScrollView
          style={styles.mobileContent}
          contentContainerStyle={styles.mobileContentContainer}
          showsVerticalScrollIndicator={false}
        >
          {activeTab === 'voice' ? <VoiceStudioView /> : <RecordsTableView />}
        </ScrollView>

        {/* Bottom Navigation Bar (2 Mobile Tabs: Voice & Records) */}
        <View style={styles.mobileBottomNav}>
          <TouchableOpacity
            style={[styles.mobileNavBtn, activeTab === 'voice' && styles.mobileNavBtnActive]}
            onPress={() => setActiveTab('voice')}
            activeOpacity={0.8}
            accessibilityLabel="Voice Tab"
          >
            <Ionicons
              name="mic"
              size={22}
              color={activeTab === 'voice' ? '#D84B78' : '#7A5C67'}
            />
            <Text style={[styles.mobileNavLabel, activeTab === 'voice' && styles.mobileNavLabelActive]}>
              Voice
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.mobileNavBtn, activeTab === 'records' && styles.mobileNavBtnActive]}
            onPress={() => setActiveTab('records')}
            activeOpacity={0.8}
            accessibilityLabel="Records Tab"
          >
            <Ionicons
              name="document-text"
              size={22}
              color={activeTab === 'records' ? '#D84B78' : '#7A5C67'}
            />
            <Text style={[styles.mobileNavLabel, activeTab === 'records' && styles.mobileNavLabelActive]}>
              Records
            </Text>
          </TouchableOpacity>
        </View>

        {/* Browser Audio Wake Overlay (single tap to enable mic if browser blocked autoplay) */}
        {needsGestureWake && (
          <TouchableOpacity
            style={styles.wakeOverlay}
            onPress={handleWakeTap}
            activeOpacity={0.9}
          >
            <View style={styles.wakeCard}>
              <Ionicons name="mic-circle" size={54} color="#D84B78" />
              <Text style={styles.wakeTitle}>Tap to Activate Hands-Free Voice</Text>
              <Text style={styles.wakeSub}>
                Browser security requires a single tap to enable continuous microphone access
              </Text>
            </View>
          </TouchableOpacity>
        )}

        <EditProfileModal
          visible={isEditProfileOpen}
          onClose={() => setIsEditProfileOpen(false)}
          onLogout={handleLogout}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  webCanvas: {
    flex: 1,
    height: '100vh' as any,
    backgroundColor: '#F7F2F4', // Soft neutral canvas behind mobile frame
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileShell: {
    width: '100%',
    maxWidth: 500, // Authentic smartphone viewport width
    height: '100%',
    backgroundColor: '#FFF8FA',
    flexDirection: 'column',
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#2D1B22',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 8,
  },
  mobileTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3DCE3',
    paddingHorizontal: 16,
    paddingVertical: 12,
    zIndex: 10,
  },
  mobileLogoGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarButton: {
    padding: 2,
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FDECF1',
    borderWidth: 1.5,
    borderColor: '#D84B78',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#D84B78',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  mobileContent: {
    flex: 1,
    backgroundColor: '#FFF8FA',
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
    borderTopColor: '#F3DCE3',
    height: 64,
    paddingBottom: 8,
    paddingTop: 6,
    zIndex: 10,
  },
  mobileNavBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    height: 48, // Standard 48px touch target
  },
  mobileNavBtnActive: {
    // Active highlight
  },
  mobileNavLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#7A5C67',
  },
  mobileNavLabelActive: {
    fontWeight: '700',
    color: '#D84B78',
  },
  wakeOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(45, 27, 34, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    padding: 20,
  },
  wakeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F3DCE3',
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
    maxWidth: 380,
    shadowColor: '#2D1B22',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 10,
    gap: 10,
  },
  wakeTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2D1B22',
    textAlign: 'center',
  },
  wakeSub: {
    fontSize: 13,
    color: '#7A5C67',
    textAlign: 'center',
    lineHeight: 18,
  },
});
