import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useHashaStore, VisitRecord, HealthCategory, PriorityLevel } from '../store/useHashaStore';
import { exportGovtExcelRegister } from '../engine/excelExporter';

interface EditableExcelGridProps {
  onExportSuccess?: (filename: string) => void;
}

export const EditableExcelGrid: React.FC<EditableExcelGridProps> = ({ onExportSuccess }) => {
  const {
    worker,
    filteredVisits,
    visits,
    recentlyUpdatedId,
    updateVisit,
    deleteVisit,
    searchQuery,
    setSearchQuery,
    filterCategory,
    setFilterCategory,
    resetToSeed,
    setNotification,
  } = useHashaStore();

  const [editingCell, setEditingCell] = useState<{ id: string; field: keyof VisitRecord } | null>(null);
  const [cellTempText, setCellTempText] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  const startEdit = (id: string, field: keyof VisitRecord, currentVal: any) => {
    setEditingCell({ id, field });
    setCellTempText(String(currentVal ?? ''));
  };

  const commitEdit = () => {
    if (editingCell) {
      updateVisit(editingCell.id, { [editingCell.field]: cellTempText });
      setEditingCell(null);
      setCellTempText('');
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const res = await exportGovtExcelRegister(worker, visits);
      if (res.success) {
        setNotification({
          type: 'success',
          title: 'Govt Excel Exported',
          message: `Successfully downloaded ${res.filename} with official NHM format.`,
          timestamp: Date.now(),
        });
        if (onExportSuccess) onExportSuccess(res.filename);
      } else {
        alert(res.error || 'Failed to export Excel register.');
      }
    } finally {
      setIsExporting(false);
    }
  };

  const confirmDelete = (id: string, name: string) => {
    if (Platform.OS === 'web') {
      if (window.confirm(`Are you sure you want to delete visit record for ${name}?`)) {
        deleteVisit(id);
      }
    } else {
      Alert.alert(
        'Confirm Delete',
        `Are you sure you want to delete visit record for ${name}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: () => deleteVisit(id) },
        ]
      );
    }
  };

  const categories: { label: string; value: string }[] = [
    { label: 'All Records', value: 'ALL' },
    { label: 'Maternal (ANC)', value: 'Maternal (ANC)' },
    { label: 'Child Care', value: 'Child Care' },
    { label: 'General Fever', value: 'General Fever' },
    { label: 'NCD / BP-Sugar', value: 'NCD / BP-Sugar' },
  ];

  return (
    <View style={styles.container}>
      {/* Table Toolbar & Search Bar */}
      <View style={styles.toolbar}>
        <View style={styles.searchWrapper}>
          <Ionicons name="search" size={16} color="#94A3B8" style={{ marginRight: 6 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by Patient, House No, Clinical note..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={16} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.actionsGroup}>
          <TouchableOpacity
            style={styles.exportBtn}
            onPress={handleExport}
            disabled={isExporting}
            activeOpacity={0.85}
          >
            <Ionicons name="download-outline" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
            <Text style={styles.exportBtnText}>
              {isExporting ? 'Exporting...' : '📥 Export Govt Excel (.xlsx)'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter Category Chips */}
      <View style={styles.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat.value}
              style={[styles.filterChip, filterCategory === cat.value && styles.filterChipActive]}
              onPress={() => setFilterCategory(cat.value)}
              activeOpacity={0.8}
            >
              <Text style={[styles.filterChipText, filterCategory === cat.value && styles.filterChipTextActive]}>
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            style={styles.resetBtn}
            onPress={resetToSeed}
            activeOpacity={0.8}
          >
            <Ionicons name="refresh-outline" size={13} color="#64748B" style={{ marginRight: 4 }} />
            <Text style={styles.resetBtnText}>Reset Seed Data</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Spreadsheet Grid Container */}
      <View style={styles.gridCard}>
        <ScrollView horizontal showsHorizontalScrollIndicator={true}>
          <View>
            {/* Table Header Row */}
            <View style={styles.headerRow}>
              <Text style={[styles.th, styles.colIndex]}>#</Text>
              <Text style={[styles.th, styles.colDate]}>Date</Text>
              <Text style={[styles.th, styles.colHouse]}>House No</Text>
              <Text style={[styles.th, styles.colName]}>Patient Name</Text>
              <Text style={[styles.th, styles.colAge]}>Age</Text>
              <Text style={[styles.th, styles.colCategory]}>Category</Text>
              <Text style={[styles.th, styles.colSymptoms]}>Symptoms / Clinical Notes (English)</Text>
              <Text style={[styles.th, styles.colAction]}>Action / Referral</Text>
              <Text style={[styles.th, styles.colPriority]}>Priority</Text>
              <Text style={[styles.th, styles.colDelete]}>Del</Text>
            </View>

            {/* Table Body Rows */}
            {filteredVisits.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="folder-open-outline" size={32} color="#CBD5E1" />
                <Text style={styles.emptyText}>No field visits match your search criteria.</Text>
              </View>
            ) : (
              filteredVisits.map((visit, index) => {
                const isHighRisk = visit.priority === 'HIGH RISK';
                const isRecentlyUpdated = recentlyUpdatedId === visit.id;

                return (
                  <View
                    key={visit.id}
                    style={[
                      styles.tableRow,
                      index % 2 === 1 && styles.tableRowAlt,
                      isHighRisk && styles.tableRowHighRisk,
                      isRecentlyUpdated && styles.tableRowYellowFlash,
                    ]}
                  >
                    {/* Index */}
                    <View style={[styles.td, styles.colIndex]}>
                      <Text style={styles.indexText}>{index + 1}</Text>
                    </View>

                    {/* Date */}
                    <View style={[styles.td, styles.colDate]}>
                      <Text style={styles.cellText}>{visit.date}</Text>
                    </View>

                    {/* House No */}
                    <TouchableOpacity
                      style={[styles.td, styles.colHouse, editingCell?.id === visit.id && editingCell?.field === 'houseNo' && styles.cellEditing]}
                      onPress={() => startEdit(visit.id, 'houseNo', visit.houseNo)}
                      activeOpacity={0.7}
                    >
                      {editingCell?.id === visit.id && editingCell?.field === 'houseNo' ? (
                        <TextInput
                          style={styles.cellInput}
                          value={cellTempText}
                          onChangeText={setCellTempText}
                          onBlur={commitEdit}
                          autoFocus
                        />
                      ) : (
                        <Text style={[styles.cellText, styles.boldCellText]}>{visit.houseNo}</Text>
                      )}
                    </TouchableOpacity>

                    {/* Patient Name */}
                    <TouchableOpacity
                      style={[styles.td, styles.colName, editingCell?.id === visit.id && editingCell?.field === 'patientName' && styles.cellEditing]}
                      onPress={() => startEdit(visit.id, 'patientName', visit.patientName)}
                      activeOpacity={0.7}
                    >
                      {editingCell?.id === visit.id && editingCell?.field === 'patientName' ? (
                        <TextInput
                          style={styles.cellInput}
                          value={cellTempText}
                          onChangeText={setCellTempText}
                          onBlur={commitEdit}
                          autoFocus
                        />
                      ) : (
                        <Text style={[styles.cellText, styles.patientNameText]}>{visit.patientName}</Text>
                      )}
                    </TouchableOpacity>

                    {/* Age */}
                    <TouchableOpacity
                      style={[styles.td, styles.colAge, editingCell?.id === visit.id && editingCell?.field === 'age' && styles.cellEditing]}
                      onPress={() => startEdit(visit.id, 'age', visit.age)}
                      activeOpacity={0.7}
                    >
                      {editingCell?.id === visit.id && editingCell?.field === 'age' ? (
                        <TextInput
                          style={styles.cellInput}
                          value={cellTempText}
                          onChangeText={setCellTempText}
                          onBlur={commitEdit}
                          keyboardType="numeric"
                          autoFocus
                        />
                      ) : (
                        <Text style={styles.cellText}>{visit.age}</Text>
                      )}
                    </TouchableOpacity>

                    {/* Category Pill */}
                    <View style={[styles.td, styles.colCategory]}>
                      <View
                        style={[
                          styles.catPill,
                          visit.category === 'Maternal (ANC)' && styles.catPillMaternal,
                          visit.category === 'Child Care' && styles.catPillChild,
                          visit.category === 'General Fever' && styles.catPillFever,
                          visit.category === 'NCD / BP-Sugar' && styles.catPillNcd,
                        ]}
                      >
                        <Text
                          style={[
                            styles.catPillText,
                            visit.category === 'Maternal (ANC)' && styles.catPillTextMaternal,
                            visit.category === 'Child Care' && styles.catPillTextChild,
                            visit.category === 'General Fever' && styles.catPillTextFever,
                            visit.category === 'NCD / BP-Sugar' && styles.catPillTextNcd,
                          ]}
                          numberOfLines={1}
                        >
                          {visit.category}
                        </Text>
                      </View>
                    </View>

                    {/* Symptoms / Clinical Notes (English) */}
                    <TouchableOpacity
                      style={[styles.td, styles.colSymptoms, editingCell?.id === visit.id && editingCell?.field === 'symptoms' && styles.cellEditing]}
                      onPress={() => startEdit(visit.id, 'symptoms', visit.symptoms)}
                      activeOpacity={0.7}
                    >
                      {editingCell?.id === visit.id && editingCell?.field === 'symptoms' ? (
                        <TextInput
                          style={styles.cellInput}
                          value={cellTempText}
                          onChangeText={setCellTempText}
                          onBlur={commitEdit}
                          autoFocus
                        />
                      ) : (
                        <Text style={styles.cellText}>{visit.symptoms}</Text>
                      )}
                    </TouchableOpacity>

                    {/* Action / Referral */}
                    <TouchableOpacity
                      style={[styles.td, styles.colAction, editingCell?.id === visit.id && editingCell?.field === 'action' && styles.cellEditing]}
                      onPress={() => startEdit(visit.id, 'action', visit.action)}
                      activeOpacity={0.7}
                    >
                      {editingCell?.id === visit.id && editingCell?.field === 'action' ? (
                        <TextInput
                          style={styles.cellInput}
                          value={cellTempText}
                          onChangeText={setCellTempText}
                          onBlur={commitEdit}
                          autoFocus
                        />
                      ) : (
                        <Text style={styles.cellText}>{visit.action}</Text>
                      )}
                    </TouchableOpacity>

                    {/* Priority Badge */}
                    <TouchableOpacity
                      style={[styles.td, styles.colPriority]}
                      onPress={() => {
                        // Cycle priority on tap: Routine -> HIGH RISK -> Follow-up -> Routine
                        const next: PriorityLevel =
                          visit.priority === 'Routine'
                            ? 'HIGH RISK'
                            : visit.priority === 'HIGH RISK'
                            ? 'Follow-up'
                            : 'Routine';
                        updateVisit(visit.id, { priority: next });
                      }}
                      activeOpacity={0.8}
                    >
                      <View
                        style={[
                          styles.priorityPill,
                          visit.priority === 'HIGH RISK' && styles.priorityPillHighRisk,
                          visit.priority === 'Routine' && styles.priorityPillRoutine,
                          visit.priority === 'Follow-up' && styles.priorityPillFollowUp,
                        ]}
                      >
                        <Text
                          style={[
                            styles.priorityPillText,
                            visit.priority === 'HIGH RISK' && styles.priorityPillTextHighRisk,
                            visit.priority === 'Routine' && styles.priorityPillTextRoutine,
                            visit.priority === 'Follow-up' && styles.priorityPillTextFollowUp,
                          ]}
                        >
                          {visit.priority}
                        </Text>
                      </View>
                    </TouchableOpacity>

                    {/* Delete button */}
                    <View style={[styles.td, styles.colDelete]}>
                      <TouchableOpacity
                        onPress={() => confirmDelete(visit.id, visit.patientName)}
                        style={styles.deleteBtn}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="trash-outline" size={16} color="#94A3B8" />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </ScrollView>
      </View>

      {/* Bottom Hint */}
      <View style={styles.footerHint}>
        <Ionicons name="information-circle-outline" size={14} color="#64748B" style={{ marginRight: 4 }} />
        <Text style={styles.footerHintText}>
          Tip: Tap any cell to edit manually, or say "Update [Name]..." to edit hands-free. Rows flash in yellow on voice update.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  searchWrapper: {
    flex: 1,
    minWidth: 260,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
  },
  actionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#047857', // Emerald Green for Excel
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    shadowColor: '#047857',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  exportBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  filterBar: {
    marginBottom: 12,
  },
  filterScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterChip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterChipActive: {
    backgroundColor: '#0F766E',
    borderColor: '#0F766E',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  resetBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  gridCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1.5,
    borderBottomColor: '#CBD5E1',
    alignItems: 'center',
  },
  th: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    alignItems: 'center',
    minHeight: 46,
    backgroundColor: '#FFFFFF',
  },
  tableRowAlt: {
    backgroundColor: '#FAFAFA',
  },
  tableRowHighRisk: {
    backgroundColor: '#FEF2F2',
    borderLeftWidth: 4,
    borderLeftColor: '#DC2626',
  },
  tableRowYellowFlash: {
    backgroundColor: '#FEF08A', // Warm Amber/Yellow flash for voice edits
  },
  td: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRightWidth: 1,
    borderRightColor: '#F1F5F9',
    justifyContent: 'center',
  },
  cellEditing: {
    backgroundColor: '#FEF9C3',
    borderWidth: 1.5,
    borderColor: '#CA8A04',
  },
  cellInput: {
    fontSize: 13,
    color: '#0F172A',
    padding: 0,
    margin: 0,
  },
  cellText: {
    fontSize: 13,
    color: '#1E293B',
    lineHeight: 18,
  },
  boldCellText: {
    fontWeight: '700',
    color: '#0F766E',
  },
  patientNameText: {
    fontWeight: '600',
    color: '#0F172A',
  },
  indexText: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '600',
    textAlign: 'center',
  },
  // Columns fixed widths
  colIndex: { width: 44, textAlign: 'center' },
  colDate: { width: 95 },
  colHouse: { width: 95 },
  colName: { width: 140 },
  colAge: { width: 55, textAlign: 'center' },
  colCategory: { width: 145 },
  colSymptoms: { width: 280 },
  colAction: { width: 240 },
  colPriority: { width: 110, alignItems: 'center' },
  colDelete: { width: 50, alignItems: 'center' },

  catPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  catPillMaternal: { backgroundColor: '#FCE7F3' },
  catPillChild: { backgroundColor: '#E0E7FF' },
  catPillFever: { backgroundColor: '#FEF3C7' },
  catPillNcd: { backgroundColor: '#E0F2FE' },

  catPillText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  catPillTextMaternal: { color: '#BE185D' },
  catPillTextChild: { color: '#4338CA' },
  catPillTextFever: { color: '#B45309' },
  catPillTextNcd: { color: '#0369A1' },

  priorityPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  priorityPillHighRisk: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  priorityPillRoutine: {
    backgroundColor: '#F1F5F9',
  },
  priorityPillFollowUp: {
    backgroundColor: '#FEF3C7',
  },

  priorityPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  priorityPillTextHighRisk: { color: '#DC2626' },
  priorityPillTextRoutine: { color: '#475569' },
  priorityPillTextFollowUp: { color: '#D97706' },

  deleteBtn: {
    padding: 6,
    borderRadius: 6,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    width: 1000,
  },
  emptyText: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 8,
  },
  footerHint: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingHorizontal: 4,
  },
  footerHintText: {
    fontSize: 11,
    color: '#64748B',
    fontStyle: 'italic',
  },
});
