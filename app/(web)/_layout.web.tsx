import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Slot, useRouter, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { HashaLogo } from '../../src/components/HashaLogo';
import { useHashaStore } from '../../src/store/useHashaStore';
import { exportGovtExcelRegister } from '../../src/engine/excelExporter';

export default function WebLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const { worker, isLoggedIn, logout, visits, setNotification } = useHashaStore();

  const handleLogout = async () => {
    await logout();
    router.replace('/web-login');
  };

  const handleQuickExport = async () => {
    const res = await exportGovtExcelRegister(worker, visits);
    if (res.success) {
      setNotification({
        type: 'success',
        title: 'Govt Excel Exported',
        message: `Downloaded ${res.filename} with official NHM format.`,
        timestamp: Date.now(),
      });
    }
  };

  const isAuthPage = pathname?.includes('web-login');

  return (
    <View style={styles.shell}>
      {/* Top Clinical Header Bar */}
      <header style={styles.webHeader as any}>
        <View style={styles.headerInner}>
          <TouchableOpacity
            style={styles.logoButton}
            onPress={() => router.push(isLoggedIn ? '/web-workspace' : '/web-login')}
            activeOpacity={0.8}
          >
            <HashaLogo size={40} variant="horizontal" showTagline={true} />
          </TouchableOpacity>

          {isLoggedIn && !isAuthPage && worker && (
            <View style={styles.headerControls}>
              {/* Profile Badge */}
              <View style={styles.workerBadge}>
                <Ionicons name="medkit" size={16} color="#0F766E" style={{ marginRight: 6 }} />
                <Text style={styles.workerBadgeText}>
                  👩‍⚕️ {worker.name} • ID: {worker.ashaId} • {worker.ward}
                </Text>
              </View>

              {/* Quick Export Button */}
              <TouchableOpacity
                style={styles.exportHeaderBtn}
                onPress={handleQuickExport}
                activeOpacity={0.85}
              >
                <Ionicons name="download-outline" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.exportHeaderText}>📥 Export Govt Excel (.xlsx)</Text>
              </TouchableOpacity>

              {/* Logout Button */}
              <TouchableOpacity
                style={styles.logoutBtn}
                onPress={handleLogout}
                activeOpacity={0.8}
              >
                <Ionicons name="log-out-outline" size={18} color="#64748B" />
                <Text style={styles.logoutText}>Logout</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </header>

      {/* Main Content Area */}
      <main style={styles.mainContainer as any}>
        <Slot />
      </main>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    minHeight: '100vh' as any,
    backgroundColor: '#F8FAFC',
  },
  webHeader: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    position: 'sticky' as any,
    top: 0,
    zIndex: 50,
    boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
  },
  headerInner: {
    maxWidth: 1440,
    marginHorizontal: 'auto',
    paddingHorizontal: 20,
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logoButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  workerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#CCFBF1',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  workerBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F766E',
  },
  exportHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#047857',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    shadowColor: '#047857',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  exportHeaderText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  logoutText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginLeft: 4,
  },
  mainContainer: {
    flex: 1,
    maxWidth: 1440,
    width: '100%',
    marginHorizontal: 'auto',
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
});
