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
import { runLlmVoiceAgent } from '../engine/llmVoiceAgent';
import {
  speakFemaleVoice,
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

  // Handles hands-free voice commands directly from the Records screen via FreeLLMAPI
  const handleVoiceQuery = async (query: string) => {
    if (!query.trim()) return;

    setVoiceNotice('Thinking...');

    const freshStore = useHashaStore.getState();
    const freshHelper = freshStore.registeredHelper;
    const freshRecords = freshStore.records;
    const todayDate = new Date().toISOString().split('T')[0];

    // Route every single spoken transcript through runLlmVoiceAgent (FreeLLMAPI + deterministic fallback)
    const llmRes = await runLlmVoiceAgent({
      transcript: query,
      registeredHelper: freshHelper,
      records: freshRecords,
      selectedDate,
      todayDate,
      activeScreen: 'records',
    });

    if (llmRes) {
      if (llmRes.toolCall.tool === 'update_patient' && llmRes.toolCall.patient_id) {
        // In-Place DB Mutation: UPDATE patients SET ... WHERE id = $1
        // patients.map(p => p.id === patient_id ? { ...p, ...updates } : p)
        // Strictly guaranteed 0 duplicates!
        await freshStore.updateRecordById(llmRes.toolCall.patient_id, {
          patientName: llmRes.toolCall.updates?.name,
          mobileNumber: llmRes.toolCall.updates?.mobile,
          age:
            llmRes.toolCall.updates?.age !== undefined && llmRes.toolCall.updates?.age !== null
              ? String(llmRes.toolCall.updates.age)
              : undefined,
          symptoms: llmRes.toolCall.updates?.symptoms,
          action: llmRes.toolCall.updates?.action,
          priority: llmRes.toolCall.updates?.priority,
          date: selectedDate,
        });
      } else if (llmRes.toolCall.tool === 'create_patient' && llmRes.toolCall.new_patient) {
        // New DB Insertion: INSERT INTO patients VALUES (...)
        await freshStore.addRecord({
          patientName: llmRes.toolCall.new_patient.name,
          mobileNumber: llmRes.toolCall.new_patient.mobile || '—',
          age:
            llmRes.toolCall.new_patient.age !== undefined && llmRes.toolCall.new_patient.age !== null
              ? String(llmRes.toolCall.new_patient.age)
              : '—',
          symptoms: llmRes.toolCall.new_patient.symptoms || 'Routine checkup',
          action: llmRes.toolCall.new_patient.action || 'Provided counseling',
          priority: llmRes.toolCall.new_patient.priority || 'ROUTINE',
          date: selectedDate,
        });
      } else {
        // Plain text response (e.g. clarification, greetings, navigation query)
        // Zero table modification!
        const act = llmRes.target_action;
        const targetDate = llmRes.target_date;

        if (act === 'navigate_voice') {
          setActiveTab('voice');
          if (Platform.OS !== 'web' && router) {
            try {
              router.push('/(android)/voice');
            } catch {}
          }
        } else if (act === 'navigate_records') {
          setActiveTab('records');
          if (Platform.OS !== 'web' && router) {
            try {
              router.push('/(android)/register');
            } catch {}
          }
        } else if (act === 'query_date' && targetDate) {
          setSelectedDate(targetDate);
          setActiveTab('records');
          if (Platform.OS !== 'web' && router) {
            try {
              router.push('/(android)/register');
            } catch {}
          }
        } else if (act === 'export_excel') {
          await handleExport();
        }
      }

      const spoken = llmRes.conversational_reply || llmRes.reply;
      const replyLang = llmRes.reply_language_bcp47 || 'te-IN';

      setVoiceNotice(spoken);
      speakFemaleVoice(spoken, replyLang);
      setTimeout(() => setVoiceNotice(''), 4500);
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
            <Ionicons name="calendar-outline" size={16} color="#D84B78" />
            <Text style={styles.dateDropdownText}>{selectedDate}</Text>
            <Ionicons
              name={showDatePicker ? 'chevron-up' : 'chevron-down'}
              size={14}
              color="#7A5C67"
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
                  {d === selectedDate && <Ionicons name="checkmark" size={14} color="#D84B78" />}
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
          <Ionicons name="volume-medium" size={16} color="#D84B78" />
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
          <Ionicons name="checkmark-circle" size={16} color="#15803D" />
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
                <Ionicons name="folder-open-outline" size={32} color="#7A5C67" />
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
                    <Text style={[styles.td, { width: 44, color: '#4B5563' }]}>{index + 1}</Text>
                    <Text style={[styles.td, { width: 140, fontWeight: '700', color: '#000000' }]}>
                      {rec.patientName}
                    </Text>
                    <Text style={[styles.td, { width: 120, color: '#000000' }]}>
                      {rec.mobileNumber || '—'}
                    </Text>
                    <Text style={[styles.td, { width: 64, color: '#000000' }]}>{rec.age}</Text>
                    <Text style={[styles.td, { width: 260, color: '#000000' }]} numberOfLines={2}>
                      {rec.symptoms}
                    </Text>
                    <Text style={[styles.td, { width: 260, color: '#000000' }]} numberOfLines={2}>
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
                      <Ionicons name="trash-outline" size={16} color="#6B7280" />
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
    color: '#7A5C67',
  },
  dateDropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3DCE3',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 8,
  },
  dateDropdownText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2D1B22',
  },
  datesDropdownMenu: {
    position: 'absolute',
    top: 40,
    left: 80,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3DCE3',
    borderRadius: 8,
    paddingVertical: 4,
    minWidth: 140,
    shadowColor: '#2D1B22',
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
    backgroundColor: '#FDECF1',
  },
  dateMenuText: {
    fontSize: 13,
    color: '#7A5C67',
  },
  dateMenuTextActive: {
    fontWeight: '700',
    color: '#D84B78',
  },
  actionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  voiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#D84B78',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
  },
  voiceBtnActive: {
    backgroundColor: '#BE123C',
  },
  voiceBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  voiceToast: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FDECF1',
    borderWidth: 1,
    borderColor: '#F3DCE3',
    borderRadius: 8,
    padding: 8,
    gap: 6,
  },
  voiceToastText: {
    fontSize: 12,
    color: '#D84B78',
    fontWeight: '600',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: '#FFF8FA',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#F3DCE3',
  },
  chipText: {
    fontSize: 12,
    color: '#7A5C67',
    fontWeight: '500',
  },
  exportBtnGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  exportBtn: {
    backgroundColor: '#D84B78',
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
    color: '#15803D',
    fontWeight: '600',
  },
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  tableWrapper: {
    minWidth: 1040,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderBottomWidth: 1,
    borderBottomColor: '#D1D5DB',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  th: {
    fontSize: 12,
    fontWeight: '700',
    color: '#000000',
    paddingHorizontal: 6,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  tableRowAlt: {
    backgroundColor: '#FFFFFF',
  },
  tableRowFlashed: {
    backgroundColor: '#F3F4F6',
  },
  td: {
    fontSize: 13,
    color: '#000000',
    paddingHorizontal: 6,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
  },
  badgeRisk: {
    backgroundColor: '#000000',
    borderColor: '#000000',
  },
  badgeRoutine: {
    backgroundColor: '#F3F4F6',
    borderColor: '#D1D5DB',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgeTextRisk: {
    color: '#FFFFFF',
  },
  badgeTextRoutine: {
    color: '#111827',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    color: '#7A5C67',
    fontWeight: '500',
  },
});
