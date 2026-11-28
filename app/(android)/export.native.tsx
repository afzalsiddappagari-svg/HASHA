import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useHashaStore } from '../../src/store/useHashaStore';
import { exportGovtExcelRegister } from '../../src/engine/excelExporter';

export default function AndroidExportScreen() {
  const { worker, visits, highRiskCount } = useHashaStore();
  const [isExporting, setIsExporting] = useState(false);
  const [lastExport, setLastExport] = useState<string | null>(null);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const res = await exportGovtExcelRegister(worker, visits);
      if (res.success) {
        setLastExport(res.filename);
      } else {
        alert(res.error || 'Failed to export');
      }
    } finally {
      setIsExporting(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <Ionicons name="document-text" size={32} color="#047857" />
        </View>

        <Text style={styles.title}>Official NHM Govt Register Export</Text>
        <Text style={styles.subtitle}>
          Standardized National Health Mission format ready for immediate portal upload or offline sharing with your PHC Medical Officer.
        </Text>

        {/* Audit Details */}
        <View style={styles.metaBox}>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>ASHA Worker:</Text>
            <Text style={styles.metaVal}>{worker?.name || 'Padma Rani'}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>ASHA ID:</Text>
            <Text style={styles.metaVal}>{worker?.ashaId || 'ASHA-1042'}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Ward / PHC:</Text>
            <Text style={styles.metaVal}>{worker?.ward || 'Ward 4'} • {worker?.phc || 'Rural PHC'}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Total Visits:</Text>
            <Text style={styles.metaValBold}>{visits.length} Beneficiaries</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>High-Risk Flags:</Text>
            <Text style={[styles.metaValBold, { color: '#DC2626' }]}>
              {highRiskCount} Flagged
            </Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>File Output:</Text>
            <Text style={styles.metaValCode}>HASHA_Register_{today}.xlsx</Text>
          </View>
        </View>

        {/* Big Emerald Export Button */}
        <TouchableOpacity
          style={styles.exportBtn}
          onPress={handleExport}
          disabled={isExporting}
          activeOpacity={0.85}
        >
          <Ionicons name="share-social-outline" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
          <Text style={styles.exportBtnText}>
            {isExporting ? 'Generating Excel...' : '📥 Export Govt Excel (.xlsx)'}
          </Text>
        </TouchableOpacity>

        {!!lastExport && (
          <View style={styles.successBanner}>
            <Ionicons name="checkmark-circle" size={18} color="#065F46" />
            <Text style={styles.successText}>
              Generated & Shared: {lastExport}
            </Text>
          </View>
        )}

        <Text style={styles.complianceNote}>
          ✔️ Compliant with Government of India NHM ASHA Daily Activity Reporting Standards.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexGrow: 1,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 18,
    padding: 22,
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  metaBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    width: '100%',
    marginBottom: 18,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  metaLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  metaVal: {
    fontSize: 12,
    color: '#1E293B',
    fontWeight: '600',
  },
  metaValBold: {
    fontSize: 12,
    color: '#0F766E',
    fontWeight: '700',
  },
  metaValCode: {
    fontSize: 11,
    color: '#047857',
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#047857',
    borderRadius: 12,
    paddingVertical: 14,
    width: '100%',
    shadowColor: '#047857',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 12,
  },
  exportBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 8,
    padding: 10,
    width: '100%',
    marginBottom: 10,
  },
  successText: {
    fontSize: 12,
    color: '#065F46',
    fontWeight: '600',
    marginLeft: 6,
    flex: 1,
  },
  complianceNote: {
    fontSize: 11,
    color: '#94A3B8',
    textAlign: 'center',
  },
});
