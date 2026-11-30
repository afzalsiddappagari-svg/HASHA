// Edit Profile Modal for HASHA
// Allows Helper to update Name & Preferred Language anytime without losing patient records
// Warm Rose Berry (#D84B78) & Crisp White (#FFFFFF) styling • Zero orange focus outlines

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useHashaStore, SUPPORTED_LANGUAGES } from '../store/useHashaStore';

interface EditProfileModalProps {
  visible: boolean;
  onClose: () => void;
  onLogout: () => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  visible,
  onClose,
  onLogout,
}) => {
  const { registeredHelper, updateHelperProfile } = useHashaStore();

  const [name, setName] = useState(registeredHelper?.fullName || 'Padma');
  const [selectedLang, setSelectedLang] = useState(
    registeredHelper?.primaryLang || registeredHelper?.preferredLang || 'te-IN'
  );
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (registeredHelper) {
      setName(registeredHelper.fullName || 'Padma');
      setSelectedLang(registeredHelper.primaryLang || registeredHelper.preferredLang || 'te-IN');
    }
  }, [registeredHelper, visible]);

  const handleSave = async () => {
    if (!name.trim()) return;

    setIsSaving(true);
    await updateHelperProfile({
      fullName: name.trim(),
      preferredLang: selectedLang,
      primaryLang: selectedLang,
    });
    setIsSaving(false);
    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 600);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
        />

        <View style={styles.modalCard}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={styles.headerTitleGroup}>
              <View style={styles.avatarIcon}>
                <Ionicons name="person" size={18} color="#D84B78" />
              </View>
              <Text style={styles.modalTitle}>Edit Profile</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close Profile Modal">
              <Ionicons name="close" size={20} color="#7A5C67" />
            </TouchableOpacity>
          </View>

          {/* Unique ID Badge (Read-Only) */}
          <View style={styles.idBadgeRow}>
            <Text style={styles.idBadgeLabel}>Unique Helper ID:</Text>
            <View style={styles.idChip}>
              <Ionicons name="shield-checkmark" size={14} color="#D84B78" />
              <Text style={styles.idChipText}>
                {registeredHelper?.uniqueId || 'ASHA-1042'}
              </Text>
            </View>
          </View>

          {/* Field 1: Helper Name */}
          <Text style={styles.fieldLabel}>Helper Name</Text>
          <View
            style={[
              styles.inputBox,
              focusedField === 'name' && styles.inputBoxFocused,
            ]}
          >
            <Ionicons name="person-outline" size={18} color="#D84B78" />
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Padma"
              placeholderTextColor="#A88B97"
              onFocus={() => setFocusedField('name')}
              onBlur={() => setFocusedField(null)}
            />
          </View>

          {/* Field 2: Preferred Language Dropdown */}
          <Text style={styles.fieldLabel}>Preferred Language</Text>
          <View style={styles.dropdownContainer}>
            <TouchableOpacity
              style={[
                styles.dropdownTrigger,
                isLangDropdownOpen && styles.dropdownTriggerActive,
              ]}
              onPress={() => setIsLangDropdownOpen(!isLangDropdownOpen)}
              activeOpacity={0.8}
            >
              <View style={styles.dropdownLeft}>
                <Ionicons name="language-outline" size={18} color="#D84B78" />
                <Text style={styles.dropdownSelectedText}>
                  {SUPPORTED_LANGUAGES.find((l) => l.code === selectedLang)?.label || 'Telugu (తెలుగు)'}
                </Text>
              </View>
              <Ionicons
                name={isLangDropdownOpen ? 'chevron-up' : 'chevron-down'}
                size={18}
                color="#7A5C67"
              />
            </TouchableOpacity>

            {isLangDropdownOpen && (
              <View style={styles.dropdownMenu}>
                {SUPPORTED_LANGUAGES.map((lang) => {
                  const isSelected = selectedLang === lang.code;
                  return (
                    <TouchableOpacity
                      key={lang.code}
                      style={[
                        styles.dropdownItem,
                        isSelected && styles.dropdownItemSelected,
                      ]}
                      onPress={() => {
                        setSelectedLang(lang.code);
                        setIsLangDropdownOpen(false);
                      }}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.dropdownItemText,
                          isSelected && styles.dropdownItemTextSelected,
                        ]}
                      >
                        {lang.label}
                      </Text>
                      {isSelected && (
                        <Ionicons name="checkmark-circle" size={16} color="#D84B78" />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {savedNotice && (
            <View style={styles.savedBanner}>
              <Ionicons name="checkmark-circle" size={16} color="#D84B78" />
              <Text style={styles.savedBannerText}>Changes saved successfully!</Text>
            </View>
          )}

          {/* Action Buttons: Save Changes & Logout */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSave}
              disabled={isSaving}
              activeOpacity={0.85}
            >
              {isSaving ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Ionicons name="save-outline" size={16} color="#FFFFFF" />
                  <Text style={styles.saveBtnText}>Save Changes</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.logoutActionBtn}
              onPress={() => {
                onClose();
                onLogout();
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="log-out-outline" size={16} color="#BE123C" />
              <Text style={styles.logoutActionText}>Logout</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(45, 27, 34, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F3DCE3',
    padding: 20,
    shadowColor: '#2D1B22',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatarIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FDECF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2D1B22',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#FFF8FA',
  },
  idBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF8FA',
    borderWidth: 1,
    borderColor: '#F3DCE3',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 14,
  },
  idBadgeLabel: {
    fontSize: 12,
    color: '#7A5C67',
    fontWeight: '600',
  },
  idChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FDECF1',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  idChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D84B78',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2D1B22',
    marginBottom: 6,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8FA',
    borderWidth: 1,
    borderColor: '#F3DCE3',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    gap: 10,
    marginBottom: 14,
  },
  inputBoxFocused: {
    borderColor: '#D84B78',
    borderWidth: 1.5,
    backgroundColor: '#FFFFFF',
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: '#2D1B22',
  },
  dropdownContainer: {
    marginBottom: 16,
    zIndex: 100,
    position: 'relative',
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF8FA',
    borderWidth: 1,
    borderColor: '#F3DCE3',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
  },
  dropdownTriggerActive: {
    borderColor: '#D84B78',
    borderWidth: 1.5,
    backgroundColor: '#FFFFFF',
  },
  dropdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dropdownSelectedText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2D1B22',
  },
  dropdownMenu: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3DCE3',
    borderRadius: 10,
    marginTop: 6,
    overflow: 'hidden',
    shadowColor: '#2D1B22',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 6,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#FFF0F4',
  },
  dropdownItemSelected: {
    backgroundColor: '#FDECF1',
  },
  dropdownItemText: {
    fontSize: 13,
    color: '#2D1B22',
    fontWeight: '500',
  },
  dropdownItemTextSelected: {
    color: '#D84B78',
    fontWeight: '700',
  },
  savedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FDECF1',
    padding: 8,
    borderRadius: 8,
    gap: 6,
    marginBottom: 12,
  },
  savedBannerText: {
    fontSize: 12,
    color: '#D84B78',
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  saveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#D84B78',
    height: 44,
    borderRadius: 10,
    gap: 6,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  logoutActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFE4E6',
    borderWidth: 1,
    borderColor: '#FECDD3',
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 10,
    gap: 6,
  },
  logoutActionText: {
    color: '#BE123C',
    fontSize: 13,
    fontWeight: '600',
  },
});
