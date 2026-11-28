import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { VoiceCaptureCard } from '../../src/components/VoiceCaptureCard';
import { useHashaStore } from '../../src/store/useHashaStore';

export default function AndroidVoiceScreen() {
  const router = useRouter();
  const { todayVisitsCount, highRiskCount } = useHashaStore();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Top 3 KPI Cards */}
      <View style={styles.kpiRow}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Today's Visits</Text>
          <Text style={styles.kpiValueTeal}>{todayVisitsCount}</Text>
        </View>

        <View style={[styles.kpiCard, styles.kpiCardRed]}>
          <Text style={styles.kpiLabelRed}>High-Risk Alerts</Text>
          <Text style={styles.kpiValueRed}>{highRiskCount}</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Output Standard</Text>
          <Text style={styles.kpiValueSmall}>Govt English (.xlsx)</Text>
        </View>
      </View>

      {/* Voice Capture Hero Card */}
      <VoiceCaptureCard
        onProcessed={() => {
          // Stay or prompt to view register
        }}
      />

      {/* Quick Navigation Action to Register */}
      <TouchableOpacity
        style={styles.viewRegisterBanner}
        onPress={() => router.push('/(android)/register')}
        activeOpacity={0.85}
      >
        <View style={styles.viewRegisterTextGroup}>
          <Ionicons name="grid-outline" size={20} color="#0F766E" />
          <Text style={styles.viewRegisterText}>
            View Field Register ({todayVisitsCount} records logged)
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color="#0F766E" />
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 14,
    paddingBottom: 30,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiCardRed: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    marginBottom: 2,
    textAlign: 'center',
  },
  kpiLabelRed: {
    fontSize: 10,
    fontWeight: '700',
    color: '#DC2626',
    textTransform: 'uppercase',
    marginBottom: 2,
    textAlign: 'center',
  },
  kpiValueTeal: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F766E',
  },
  kpiValueRed: {
    fontSize: 18,
    fontWeight: '800',
    color: '#DC2626',
  },
  kpiValueSmall: {
    fontSize: 11,
    fontWeight: '800',
    color: '#047857',
    textAlign: 'center',
  },
  viewRegisterBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 12,
    padding: 12,
    marginTop: 14,
  },
  viewRegisterTextGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewRegisterText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#065F46',
    marginLeft: 8,
  },
});
