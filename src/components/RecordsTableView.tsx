// Clean Records Table View for HASHA
// Date Dropdown • SheetJS Excel Export • Compound Edit Yellow Flash • Clinical Aesthetics

import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useHashaStore } from '../store/useHashaStore';
import { exportRecordsToExcel } from '../engine/excelExporter';
import { parseVoiceInput } from '../engine/voiceParser';
import {
  speakFemaleMicGreeting,
  speakNavigationConfirmation,
  speakDateQueryConfirmation,
  speakExportConfirmation,
} from '../engine/femaleVoiceEngine';
import { useRouter } from 'expo-router';

export const RecordsTableView: React.FC = () => {
  const {
    registeredHelper,
    selectedDate,
    setSelectedDate,
    setActiveTab,
    getAvailableDates,
    getFilteredRecords,
    getRecordsForDate,
    lastUpdatedId,
    deleteRecord,
  } = useHashaStore();

  let router: any = null;
  try {
    router = useRouter();
  } catch {}

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState('');
  const [voiceNotice, setVoiceNotice] = useState('');
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const dates = getAvailableDates();
  const records = getFilteredRecords();

  const helperId = registeredHelper?.uniqueId || 'ASHA-1042';
  const helperName = registeredHelper?.fullName || 'Padma';

  const handleExport = async () => {
    setIsExporting(true);
    setExportNotice('');
    const result = await exportRecordsToExcel({
      uniqueId: helperId,
      helperName,
      selectedDate,
      records,
    });
    setIsExporting(false);
    if (result.success) {
      setExportNotice(`Exported ${result.filename}`);
      setTimeout(() => setExportNotice(''), 4000);
    }
  };

  // Handles hands-free voice commands directly from the Records screen
  const handleVoiceQuery = async (query: string) => {
    if (!query.trim()) return;
    const result = parseVoiceInput(query, selectedDate);

    if (result.mode === 'OPEN_VOICE') {
      setActiveTab('voice');
      if (Platform.OS !== 'web' && router) {
        try {
          router.push('/(android)/voice');
        } catch {}
      }
      const { replyText } = speakNavigationConfirmation({
        helperName,
        targetTab: 'voice',
        spokenText: query,
      });
      setVoiceNotice(replyText);
      setTimeout(() => setVoiceNotice(''), 4000);
    } else if (result.mode === 'QUERY_DATE_RECORDS') {
      const targetDate = result.targetDate || selectedDate;
      setSelectedDate(targetDate);
      const count = getRecordsForDate(targetDate).length;
      const { replyText } = speakDateQueryConfirmation({
        helperName,
        date: targetDate,
        count,
        spokenText: query,
      });
      setVoiceNotice(replyText);
      setTimeout(() => setVoiceNotice(''), 4500);
    } else if (result.mode === 'EXPORT_EXCEL') {
      await handleExport();
      const { replyText } = speakExportConfirmation({
        helperName,
        date: selectedDate,
        spokenText: query,
      });
      setVoiceNotice(replyText);
      setTimeout(() => setVoiceNotice(''), 4000);
    } else if (result.mode === 'OPEN_RECORDS') {
      const { replyText } = speakNavigationConfirmation({
        helperName,
        targetTab: 'records',
        spokenText: query,
      });
      setVoiceNotice(replyText);
      setTimeout(() => setVoiceNotice(''), 4000);
    }
  };

  // Toggle voice listening on Records screen
  const handleToggleVoice = () => {
    if (isListening) {
      setIsListening(false);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
      return;
    }

    speakFemaleMicGreeting(helperName);

    if (typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        try {
          const rec = new SpeechRecognition();
          rec.continuous = false;
          rec.interimResults = false;
          rec.lang = registeredHelper?.primaryLang || 'en-IN';
          rec.onresult = (e: any) => {
            const transcript = e.results[0][0].transcript;
            setIsListening(false);
            if (transcript) {
              handleVoiceQuery(transcript);
            }
          };
          rec.onerror = () => setIsListening(false);
          rec.onend = () => setIsListening(false);
          rec.start();
          recognitionRef.current = rec;
          setIsListening(true);
          setVoiceNotice('Listening for date query or voice command...');
          return;
        } catch (e) {
          console.warn('Speech error', e);
        }
      }
    }
    setIsListening(true);
    setVoiceNotice('Listening...');
  };

  return (
    <View style={styles.container}>
      {/* Top Controls Bar (Date Dropdown + Voice Query Button + Export Excel Button) */}
      <View style={styles.controlsBar}>
        {/* Date Selector Dropdown */}
        <View style={styles.dateSelectorGroup}>
          <Text style={styles.controlLabel}>Select Date:</Text>
          <TouchableOpacity
            style={styles.dateDropdownBtn}
            onPress={() => setShowDatePicker(!showDatePicker)}
            activeOpacity={0.8}
          >
            <Ionicons name="calendar-outline" size={16} color="#0F766E" />
            <Text style={styles.dateDropdownText}>{selectedDate}</Text>
            <Ionicons
              name={showDatePicker ? 'chevron-up' : 'chevron-down'}
              size={14}
              color="#64748B"
            />
          </TouchableOpacity>

          {showDatePicker && (
            <View style={styles.datesDropdownMenu}>
              {dates.map((d) => (
                <TouchableOpacity
                  key={d}
                  style={[styles.dateMenuItem, d === selectedDate && styles.dateMenuItemActive]}
                  onPress={() => {
                    setSelectedDate(d);
                    setShowDatePicker(false);
                  }}
                >
                  <Text style={[styles.dateMenuText, d === selectedDate && styles.dateMenuTextActive]}>
                    {d}
                  </Text>
                  {d === selectedDate && <Ionicons name="checkmark" size={14} color="#0F766E" />}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Action Buttons: Voice Query + Export Excel */}
        <View style={styles.actionsGroup}>
          <TouchableOpacity
            style={[styles.voiceBtn, isListening && styles.voiceBtnActive]}
            onPress={handleToggleVoice}
            activeOpacity={0.85}
          >
            <Ionicons name={isListening ? 'radio' : 'mic'} size={16} color="#FFFFFF" />
            <Text style={styles.voiceBtnText}>{isListening ? 'Listening...' : 'Voice Query'}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.exportBtn}
            onPress={handleExport}
            disabled={isExporting}
            activeOpacity={0.85}
          >
            {isExporting ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <View style={styles.exportBtnContent}>
                <Ionicons name="download-outline" size={16} color="#FFFFFF" />
                <Text style={styles.exportBtnText}>Export Excel</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Voice feedback toast */}
      {voiceNotice ? (
        <View style={styles.voiceToast}>
          <Ionicons name="volume-medium" size={16} color="#0F766E" />
          <Text style={styles.voiceToastText}>{voiceNotice}</Text>
        </View>
      ) : null}

      {/* Quick Voice Intent Chips for Records Screen */}
      <View style={styles.chipsRow}>
        <TouchableOpacity
          style={styles.chip}
          onPress={() => handleVoiceQuery('November 27 records chupinchu')}
        >
          <Text style={styles.chipText}>November 27 records</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.chip}
          onPress={() => handleVoiceQuery('yesterday records')}
        >
          <Text style={styles.chipText}>yesterday records</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.chip}
          onPress={() => handleVoiceQuery('export excel')}
        >
          <Text style={styles.chipText}>export excel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.chip}
          onPress={() => handleVoiceQuery('open voice')}
        >
          <Text style={styles.chipText}>open voice</Text>
        </TouchableOpacity>
      </View>

      {/* Export notification badge */}
      {exportNotice ? (
        <View style={styles.exportToast}>
          <Ionicons name="checkmark-circle" size={16} color="#047857" />
          <Text style={styles.exportToastText}>{exportNotice}</Text>
        </View>
      ) : null}

      {/* Clean Records Table */}
      <View style={styles.tableCard}>
        <ScrollView horizontal showsHorizontalScrollIndicator={true}>
          <View style={styles.tableWrapper}>
            {/* Table Header */}
            <View style={styles.tableHeaderRow}>
              <Text style={[styles.th, { width: 44 }]}>#</Text>
              <Text style={[styles.th, { width: 140 }]}>Patient Name</Text>
              <Text style={[styles.th, { width: 120 }]}>Mobile Number</Text>
              <Text style={[styles.th, { width: 64 }]}>Age</Text>
              <Text style={[styles.th, { width: 260 }]}>Symptoms (English)</Text>
              <Text style={[styles.th, { width: 260 }]}>Action / Referral</Text>
              <Text style={[styles.th, { width: 110 }]}>Priority</Text>
              <Text style={[styles.th, { width: 44 }]}></Text>
            </View>

            {/* Table Rows */}
            {records.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="folder-open-outline" size={32} color="#94A3B8" />
                <Text style={styles.emptyText}>No patient visits recorded for {selectedDate}</Text>
              </View>
            ) : (
              records.map((rec, index) => {
                const isRecentlyUpdated = rec.id === lastUpdatedId;
                const isHighRisk = rec.priority === 'HIGH RISK';

                return (
                  <View
                    key={rec.id}
                    style={[
                      styles.tableRow,
                      index % 2 === 1 && styles.tableRowAlt,
                      isRecentlyUpdated && styles.tableRowFlashed,
                    ]}
                  >
                    <Text style={[styles.td, { width: 44, color: '#64748B' }]}>{index + 1}</Text>
                    <Text style={[styles.td, { width: 140, fontWeight: '700', color: '#0F172A' }]}>
                      {rec.patientName}
                    </Text>
                    <Text style={[styles.td, { width: 120, color: '#334155' }]}>
                      {rec.mobileNumber || '—'}
                    </Text>
                    <Text style={[styles.td, { width: 64, color: '#334155' }]}>{rec.age}</Text>
                    <Text style={[styles.td, { width: 260, color: '#334155' }]} numberOfLines={2}>
                      {rec.symptoms}
                    </Text>
                    <Text style={[styles.td, { width: 260, color: '#334155' }]} numberOfLines={2}>
                      {rec.action}
                    </Text>
                    <View style={{ width: 110, justifyContent: 'center' }}>
                      <View style={[styles.badge, isHighRisk ? styles.badgeRisk : styles.badgeRoutine]}>
                        <Text style={[styles.badgeText, isHighRisk ? styles.badgeTextRisk : styles.badgeTextRoutine]}>
                          {rec.priority}
                        </Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      style={{ width: 44, alignItems: 'center', justifyContent: 'center' }}
                      onPress={() => deleteRecord(rec.id)}
                    >
                      <Ionicons name="trash-outline" size={16} color="#94A3B8" />
                    </TouchableOpacity>
                  </View>
                );
              })
            )}
          </View>
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 14,
  },
  controlsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  dateSelectorGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    position: 'relative',
    zIndex: 20,
  },
  controlLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  dateDropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 8,
  },
  dateDropdownText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  datesDropdownMenu: {
    position: 'absolute',
    top: 40,
    left: 80,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingVertical: 4,
    minWidth: 140,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
    zIndex: 30,
  },
  dateMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  dateMenuItemActive: {
    backgroundColor: '#F0FDFA',
  },
  dateMenuText: {
    fontSize: 13,
    color: '#334155',
  },
  dateMenuTextActive: {
    fontWeight: '700',
    color: '#0F766E',
  },
  actionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  voiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F766E',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
  },
  voiceBtnActive: {
    backgroundColor: '#DC2626',
  },
  voiceBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  voiceToast: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    borderRadius: 8,
    padding: 8,
    gap: 6,
  },
  voiceToastText: {
    fontSize: 12,
    color: '#0F766E',
    fontWeight: '600',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: '#F1F5F9',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chipText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
  },
  exportBtnGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  exportBtn: {
    backgroundColor: '#047857',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  exportBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  exportBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  exportToast: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 8,
    padding: 8,
    gap: 6,
  },
  exportToastText: {
    fontSize: 12,
    color: '#047857',
    fontWeight: '600',
  },
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
  },
  tableWrapper: {
    minWidth: 1040,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  th: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    paddingHorizontal: 6,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  tableRowAlt: {
    backgroundColor: '#FAFCFE',
  },
  tableRowFlashed: {
    backgroundColor: '#FEF08A', // Warm yellow highlight on voice edit
  },
  td: {
    fontSize: 13,
    paddingHorizontal: 6,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeRisk: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  badgeRoutine: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgeTextRisk: {
    color: '#DC2626',
  },
  badgeTextRoutine: {
    color: '#047857',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    color: '#94A3B8',
    fontWeight: '500',
  },
});
