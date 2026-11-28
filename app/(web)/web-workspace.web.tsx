import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useHashaStore } from '../../src/store/useHashaStore';
import { VoiceCaptureCard } from '../../src/components/VoiceCaptureCard';
import { EditableExcelGrid } from '../../src/components/EditableExcelGrid';

export default function WebWorkspaceScreen() {
  const { todayVisitsCount, highRiskCount, notification, setNotification } = useHashaStore();

  return (
    <View style={styles.workspaceWrapper}>
      {/* Top Floating Notification Toast */}
      {notification && (
        <View
          style={[
            styles.toastBox,
            notification.type === 'alert' && styles.toastBoxAlert,
            notification.type === 'success' && styles.toastBoxSuccess,
          ]}
        >
          <Ionicons
            name={
              notification.type === 'alert'
                ? 'alert-circle'
                : notification.type === 'success'
                ? 'checkmark-circle'
                : 'information-circle'
            }
            size={20}
            color={
              notification.type === 'alert'
                ? '#DC2626'
                : notification.type === 'success'
                ? '#047857'
                : '#0F766E'
            }
            style={{ marginRight: 8 }}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.toastTitle}>{notification.title}</Text>
            <Text style={styles.toastMessage}>{notification.message}</Text>
          </View>
          <Text
            style={styles.toastClose}
            onPress={() => setNotification(null)}
          >
            ✕
          </Text>
        </View>
      )}

      {/* Top Summary Strip (3 Compact KPI Cards) */}
      <View style={styles.kpiStrip}>
        {/* KPI 1 */}
        <View style={styles.kpiCard}>
          <View style={styles.kpiIconWrapperTeal}>
            <Ionicons name="home" size={20} color="#0F766E" />
          </View>
          <View>
            <Text style={styles.kpiTitle}>Today's Home Visits</Text>
            <View style={styles.kpiValueRow}>
              <Text style={styles.kpiValueTeal}>{todayVisitsCount}</Text>
              <Text style={styles.kpiUnit}>households recorded</Text>
            </View>
          </View>
        </View>

        {/* KPI 2 */}
        <View style={[styles.kpiCard, styles.kpiCardRed]}>
          <View style={styles.kpiIconWrapperRed}>
            <Ionicons name="warning" size={20} color="#DC2626" />
          </View>
          <View>
            <Text style={styles.kpiTitleRed}>High-Risk Danger Flags</Text>
            <View style={styles.kpiValueRow}>
              <Text style={styles.kpiValueRed}>{highRiskCount}</Text>
              <Text style={styles.kpiUnitRed}>ANC / Medical alerts</Text>
            </View>
          </View>
        </View>

        {/* KPI 3 */}
        <View style={styles.kpiCard}>
          <View style={styles.kpiIconWrapperGreen}>
            <Ionicons name="globe-outline" size={20} color="#047857" />
          </View>
          <View>
            <Text style={styles.kpiTitle}>Output Standard</Text>
            <View style={styles.kpiValueRow}>
              <Text style={styles.kpiValueGreen}>Govt English (.xlsx)</Text>
              <Text style={styles.kpiUnit}>Auto-Standardized</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Main Split Grid (Voice Studio Left | Excel Register Right) */}
      <View style={styles.splitLayout}>
        {/* Left Column: Hands-Free Voice Studio */}
        <View style={styles.leftStudioColumn}>
          <VoiceCaptureCard />
        </View>

        {/* Right Column: Editable Govt-Ready Excel Register */}
        <View style={styles.rightRegisterColumn}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="grid" size={20} color="#0F766E" style={{ marginRight: 8 }} />
              <Text style={styles.sectionTitle}>Editable Govt-Ready Field Register</Text>
            </View>
            <Text style={styles.sectionSubtitle}>
              Live bi-directional synchronization with voice commands. Cells flash in yellow on voice update.
            </Text>
          </View>

          <EditableExcelGrid />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  workspaceWrapper: {
    width: '100%',
  },
  toastBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  toastBoxAlert: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  toastBoxSuccess: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  toastTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  toastMessage: {
    fontSize: 12,
    color: '#334155',
    marginTop: 1,
  },
  toastClose: {
    fontSize: 16,
    color: '#94A3B8',
    padding: 6,
    fontWeight: '700',
    cursor: 'pointer' as any,
  },
  kpiStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 20,
  },
  kpiCard: {
    flex: 1,
    minWidth: 260,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
  },
  kpiCardRed: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  kpiIconWrapperTeal: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  kpiIconWrapperRed: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  kpiIconWrapperGreen: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  kpiTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  kpiTitleRed: {
    fontSize: 12,
    fontWeight: '700',
    color: '#DC2626',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  kpiValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 2,
  },
  kpiValueTeal: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F766E',
    marginRight: 6,
  },
  kpiValueRed: {
    fontSize: 22,
    fontWeight: '800',
    color: '#DC2626',
    marginRight: 6,
  },
  kpiValueGreen: {
    fontSize: 18,
    fontWeight: '800',
    color: '#047857',
    marginRight: 6,
  },
  kpiUnit: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  kpiUnitRed: {
    fontSize: 12,
    color: '#EF4444',
    fontWeight: '600',
  },
  splitLayout: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
    alignItems: 'flex-start',
  },
  leftStudioColumn: {
    flex: 1,
    minWidth: 360,
    maxWidth: 480,
  },
  rightRegisterColumn: {
    flex: 2,
    minWidth: 480,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
});
