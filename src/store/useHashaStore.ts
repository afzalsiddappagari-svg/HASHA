// Single-Helper Account & Compound Data Store for HASHA
// Enforces Single-Helper Device Lock & Keyed Patient Records

import { useState, useEffect } from 'react';
import { Platform } from 'react-native';

export interface AshaHelper {
  fullName: string;
  uniqueId: string;
  mobileNumber: string;
  preferredLang?: string;
  primaryLang?: string;
  createdAt: string;
}

export type HelperProfile = AshaHelper;

export interface LanguageOption {
  code: string;
  name: string;
  label: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'te-IN', name: 'Telugu', label: 'Telugu (తెలుగు)' },
  { code: 'hi-IN', name: 'Hindi', label: 'Hindi (हिन्दी)' },
  { code: 'en-IN', name: 'English', label: 'English' },
  { code: 'ta-IN', name: 'Tamil', label: 'Tamil (தமிழ்)' },
  { code: 'kn-IN', name: 'Kannada', label: 'Kannada (ಕನ್ನಡ)' },
  { code: 'bn-IN', name: 'Bengali', label: 'Bengali (বাংলা)' },
  { code: 'mr-IN', name: 'Marathi', label: 'Marathi (मराठी)' },
];

export interface PatientRecord {
  id: string;
  date: string; // YYYY-MM-DD
  patientName: string;
  mobileNumber: string;
  age: string;
  symptoms: string;
  action: string;
  priority: 'HIGH RISK' | 'ROUTINE';
  updatedAt?: number;
}

const STORAGE_KEYS = {
  REGISTERED_HELPER: '@hasha_registered_helper',
  CURRENT_SESSION: '@hasha_current_session',
  recordsKey: (uniqueId: string) => `@hasha_records_${uniqueId.trim().toUpperCase()}`,
};

// Cross-platform storage helper (Web localStorage vs Native AsyncStorage)
const storage = {
  async getItem(key: string): Promise<string | null> {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      return await AsyncStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
        return;
      }
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.setItem(key, value);
    } catch {}
  },
  async removeItem(key: string): Promise<void> {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
        return;
      }
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.removeItem(key);
    } catch {}
  },
};

// Realistic initial Pan-India records for initial account seeding
export const SEED_PATIENT_RECORDS: PatientRecord[] = [
  {
    id: 'REC-101',
    date: '2026-11-28',
    patientName: 'Anitha',
    mobileNumber: '9876543210',
    age: '24',
    symptoms: '8 months pregnant, pedal edema (foot swelling) & elevated BP',
    action: 'Referred to Primary Health Centre (PHC) immediately for preeclampsia evaluation',
    priority: 'HIGH RISK',
  },
  {
    id: 'REC-102',
    date: '2026-11-28',
    patientName: 'Sunita Devi',
    mobileNumber: '9123456780',
    age: '25',
    symptoms: '6 months pregnant, mild dizziness, pale conjunctiva',
    action: 'Provided Iron-Folic Acid tablets (IFA) & dietary counseling',
    priority: 'ROUTINE',
  },
  {
    id: 'REC-103',
    date: '2026-11-28',
    patientName: 'Kavitha',
    mobileNumber: '9876543210', // Shares family phone with Anitha
    age: '28',
    symptoms: 'Mild fever & persistent headache',
    action: 'Paracetamol 500mg provided, advised hydration & rest',
    priority: 'ROUTINE',
  },
  {
    id: 'REC-104',
    date: '2026-11-28',
    patientName: 'Ramesh Kumar',
    mobileNumber: '9440123456',
    age: '58',
    symptoms: 'Elevated blood pressure (145/95) & sugar checkup',
    action: 'Scheduled weekly NCD clinic follow-up at Sub-Centre',
    priority: 'ROUTINE',
  },
  {
    id: 'REC-105',
    date: '2026-11-27', // Past working date
    patientName: 'Lakshmi',
    mobileNumber: '9848011223',
    age: '31',
    symptoms: 'Postpartum checkup, 2 weeks post delivery, healing well',
    action: 'Advised exclusive breastfeeding & newborn immunization schedule',
    priority: 'ROUTINE',
  },
  {
    id: 'REC-106',
    date: '2026-11-27', // Past working date
    patientName: 'Rajeshwari',
    mobileNumber: '9959088776',
    age: '22',
    symptoms: 'High fever (103°F) with chills & severe body ache',
    action: 'Urgent referral to PHC for malaria blood smear',
    priority: 'HIGH RISK',
  },
  {
    id: 'REC-107',
    date: '2026-11-25', // Past working date
    patientName: 'Baby Aarav',
    mobileNumber: '9701234567',
    age: '9 months',
    symptoms: 'Due for Measles-Rubella (MR) 1st dose & Vitamin A',
    action: 'Administered MR-1 vaccine & Vitamin A drops recorded in MCP card',
    priority: 'ROUTINE',
  },
];

// In-Memory Shared State
let globalRegisteredHelper: AshaHelper | null = null;
let globalIsLoggedIn: boolean = false;
let globalRecords: PatientRecord[] = [];
let globalIsLoaded: boolean = false;
let globalActiveTab: 'voice' | 'records' = 'voice';
let globalSelectedDate: string = '2026-11-28';
let globalLastUpdatedId: string | null = null;

const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

// Initial storage hydration
async function initStore() {
  try {
    const registeredJson = await storage.getItem(STORAGE_KEYS.REGISTERED_HELPER);
    if (registeredJson) {
      globalRegisteredHelper = JSON.parse(registeredJson);
    }

    const sessionJson = await storage.getItem(STORAGE_KEYS.CURRENT_SESSION);
    if (sessionJson && globalRegisteredHelper) {
      const session = JSON.parse(sessionJson);
      if (session.uniqueId === globalRegisteredHelper.uniqueId) {
        globalIsLoggedIn = true;
      }
    }

    // Load records for active helper
    if (globalRegisteredHelper) {
      const key = STORAGE_KEYS.recordsKey(globalRegisteredHelper.uniqueId);
      const recordsJson = await storage.getItem(key);
      if (recordsJson) {
        globalRecords = JSON.parse(recordsJson);
      } else {
        // Seed initial records for new helper
        globalRecords = [...SEED_PATIENT_RECORDS];
        await storage.setItem(key, JSON.stringify(globalRecords));
      }
    }
  } catch (err) {
    console.warn('Init store error:', err);
  } finally {
    globalIsLoaded = true;
    notify();
  }
}

initStore();

/**
 * Registers the single helper on this device permanently.
 */
const registerHelper = async (data: {
  fullName: string;
  uniqueId: string;
  mobileNumber: string;
  preferredLang?: string;
  primaryLang?: string;
}): Promise<boolean> => {
  try {
    const cleanId = data.uniqueId.trim().toUpperCase();
    const newHelper: AshaHelper = {
      fullName: data.fullName.trim(),
      preferredLang: data.preferredLang || 'Telugu',
      primaryLang: data.primaryLang || 'te-IN',
      uniqueId: cleanId,
      mobileNumber: data.mobileNumber.trim(),
      createdAt: new Date().toISOString(),
    };

    globalRegisteredHelper = newHelper;
    globalIsLoggedIn = true;
    globalRecords = [...SEED_PATIENT_RECORDS];

    await storage.setItem(STORAGE_KEYS.REGISTERED_HELPER, JSON.stringify(newHelper));
    await storage.setItem(STORAGE_KEYS.CURRENT_SESSION, JSON.stringify({ uniqueId: cleanId }));
    await storage.setItem(STORAGE_KEYS.recordsKey(cleanId), JSON.stringify(globalRecords));

    notify();
    return true;
  } catch (err) {
    console.warn('Register helper error:', err);
    return false;
  }
};

/**
 * Updates the helper profile (Name, preferred language, mobile number)
 * without losing any patient records.
 */
const updateHelperProfile = async (updates: {
  fullName?: string;
  preferredLang?: string;
  primaryLang?: string;
  mobileNumber?: string;
}): Promise<boolean> => {
  if (!globalRegisteredHelper) return false;
  const updated: AshaHelper = {
    ...globalRegisteredHelper,
    ...(updates.fullName ? { fullName: updates.fullName.trim() } : {}),
    ...(updates.preferredLang ? { preferredLang: updates.preferredLang } : {}),
    ...(updates.primaryLang ? { primaryLang: updates.primaryLang } : {}),
    ...(updates.mobileNumber ? { mobileNumber: updates.mobileNumber.trim() } : {}),
  };
  globalRegisteredHelper = updated;
  await storage.setItem(STORAGE_KEYS.REGISTERED_HELPER, JSON.stringify(updated));
  notify();
  return true;
};

/**
 * Logs in returning user via Unique ID only
 */
const loginWithId = async (enteredId: string): Promise<boolean> => {
  if (!globalRegisteredHelper) return false;
  const cleanId = enteredId.trim().toUpperCase();
  if (cleanId === globalRegisteredHelper.uniqueId.toUpperCase()) {
    globalIsLoggedIn = true;
    await storage.setItem(STORAGE_KEYS.CURRENT_SESSION, JSON.stringify({ uniqueId: cleanId }));

    const recordsJson = await storage.getItem(STORAGE_KEYS.recordsKey(cleanId));
    if (recordsJson) {
      globalRecords = JSON.parse(recordsJson);
    } else {
      globalRecords = [...SEED_PATIENT_RECORDS];
      await storage.setItem(STORAGE_KEYS.recordsKey(cleanId), JSON.stringify(globalRecords));
    }

    notify();
    return true;
  }
  return false;
};

/**
 * Logs out active session
 */
const logout = async () => {
  globalIsLoggedIn = false;
  await storage.removeItem(STORAGE_KEYS.CURRENT_SESSION);
  notify();
};

/**
 * Resets device registration
 */
const resetDeviceRegistration = async () => {
  globalRegisteredHelper = null;
  globalIsLoggedIn = false;
  globalRecords = [...SEED_PATIENT_RECORDS];
  await storage.removeItem(STORAGE_KEYS.REGISTERED_HELPER);
  await storage.removeItem(STORAGE_KEYS.CURRENT_SESSION);
  notify();
};

/**
 * Switch between Voice and Records tabs
 */
const setActiveTab = (tab: 'voice' | 'records') => {
  globalActiveTab = tab;
  notify();
};

/**
 * Set selected date for viewing records
 */
const setSelectedDate = (date: string) => {
  globalSelectedDate = date;
  notify();
};

/**
 * Returns list of unique working dates (newest first)
 */
const getAvailableDates = (): string[] => {
  const today = '2026-11-28';
  const datesSet = new Set<string>([today, globalSelectedDate]);
  globalRecords.forEach((r) => {
    if (r.date) datesSet.add(r.date);
  });
  return Array.from(datesSet).sort((a, b) => b.localeCompare(a));
};

/**
 * Returns patient records for the currently selected date
 */
const getFilteredRecords = (): PatientRecord[] => {
  return globalRecords.filter((r) => r.date === globalSelectedDate);
};

/**
 * Returns patient records for a specific requested date
 */
const getRecordsForDate = (date: string): PatientRecord[] => {
  return globalRecords.filter((r) => r.date === date);
};

/**
 * Adds a new patient record
 */
const addRecord = async (
  data: Omit<PatientRecord, 'id' | 'updatedAt' | 'date'> & { date?: string }
): Promise<string> => {
  const id = `REC-${Date.now().toString().slice(-4)}`;
  const newRecord: PatientRecord = {
    id,
    date: data.date || globalSelectedDate || '2026-11-28',
    patientName: data.patientName || 'Beneficiary',
    mobileNumber: data.mobileNumber || '—',
    age: data.age || '—',
    symptoms: data.symptoms || 'Routine checkup',
    action: data.action || 'Provided counseling',
    priority: data.priority || 'ROUTINE',
    updatedAt: Date.now(),
  };

  globalRecords = [newRecord, ...globalRecords];
  if (globalRegisteredHelper) {
    await storage.setItem(
      STORAGE_KEYS.recordsKey(globalRegisteredHelper.uniqueId),
      JSON.stringify(globalRecords)
    );
  }
  notify();
  return id;
};

export interface SaveOrUpdateRecordParams {
  id?: string | null;
  patientName?: string;
  mobileNumber?: string;
  age?: string;
  symptoms?: string;
  action?: string;
  priority?: 'HIGH RISK' | 'ROUTINE';
  spokenColumns?: Array<'name' | 'mobile' | 'age' | 'symptoms' | 'action' | 'priority'>;
  date?: string;
}

/**
 * Fresh-State Key-Value Record Matching & Live Re-Render:
 * Matches existing record on active date by digits-only mobileNumber OR case-insensitive patientName:
 * - If Matched: Updates ONLY the columns spoken in this utterance in-place (leaving unspoken columns untouched)
 *   and returns a new array reference (records.map(...)) so UI re-renders immediately.
 * - If Not Matched: Inserts a new row with the spoken column values and sensible defaults for omitted columns.
 */
const saveOrUpdateRecord = async (
  params: SaveOrUpdateRecordParams
): Promise<{ actionType: 'updated' | 'created'; record: PatientRecord }> => {
  const activeDate = params.date || globalSelectedDate;
  const targetName = (params.patientName || '').trim();
  const nameClean = targetName.toLowerCase();
  const mobileDigits = (params.mobileNumber || '').replace(/\D/g, '');
  const spoken = params.spokenColumns || [];

  let matchIdx = -1;

  // 0. Match by ID if provided (e.g. LLM matchedRecordId)
  if (params.id) {
    matchIdx = globalRecords.findIndex((r) => r.id === params.id);
  }

  // 1. Match by digits-only mobileNumber on activeDate (fallback to all records)
  if (mobileDigits.length >= 6) {
    matchIdx = globalRecords.findIndex((r) => {
      const sameDate = !r.date || r.date === activeDate;
      const rDigits = (r.mobileNumber || '').replace(/\D/g, '');
      return sameDate && rDigits.length >= 6 && (rDigits.includes(mobileDigits) || mobileDigits.includes(rDigits));
    });

    if (matchIdx === -1) {
      matchIdx = globalRecords.findIndex((r) => {
        const rDigits = (r.mobileNumber || '').replace(/\D/g, '');
        return rDigits.length >= 6 && (rDigits.includes(mobileDigits) || mobileDigits.includes(rDigits));
      });
    }
  }

  // 2. Match by case-insensitive patientName on activeDate (fallback to all records)
  if (matchIdx === -1 && nameClean && nameClean !== 'beneficiary' && nameClean.length >= 2) {
    matchIdx = globalRecords.findIndex((r) => {
      const sameDate = !r.date || r.date === activeDate;
      const rName = (r.patientName || '').toLowerCase().trim();
      return (
        sameDate &&
        rName !== 'beneficiary' &&
        (rName === nameClean || rName.includes(nameClean) || nameClean.includes(rName))
      );
    });

    if (matchIdx === -1) {
      matchIdx = globalRecords.findIndex((r) => {
        const rName = (r.patientName || '').toLowerCase().trim();
        return (
          rName !== 'beneficiary' &&
          (rName === nameClean || rName.includes(nameClean) || nameClean.includes(rName))
        );
      });
    }
  }

  if (matchIdx !== -1) {
    const existing = globalRecords[matchIdx];

    // Only update spoken columns; leave unspoken columns untouched!
    const resolvedName =
      (spoken.length === 0 || spoken.includes('name')) && targetName && targetName.toLowerCase() !== 'beneficiary'
        ? targetName
        : existing.patientName;

    const resolvedMobile =
      (spoken.length === 0 || spoken.includes('mobile')) && mobileDigits.length >= 6
        ? params.mobileNumber!
        : existing.mobileNumber;

    const resolvedAge =
      (spoken.length === 0 || spoken.includes('age')) && params.age && params.age !== '—'
        ? params.age
        : existing.age;

    const resolvedSymptoms =
      (spoken.length === 0 || spoken.includes('symptoms')) && params.symptoms && params.symptoms.trim()
        ? params.symptoms
        : existing.symptoms;

    const resolvedAction =
      (spoken.length === 0 || spoken.includes('action')) && params.action && params.action.trim()
        ? params.action
        : existing.action;

    const resolvedPriority =
      (spoken.length === 0 || spoken.includes('priority')) && params.priority
        ? params.priority
        : existing.priority;

    const updated: PatientRecord = {
      ...existing,
      patientName: resolvedName,
      mobileNumber: resolvedMobile,
      age: resolvedAge,
      symptoms: resolvedSymptoms,
      action: resolvedAction,
      priority: resolvedPriority,
      updatedAt: Date.now(),
    };

    // Return new array reference in-place (records.map(...)) so UI re-renders immediately
    globalRecords = globalRecords.map((r, idx) => (idx === matchIdx ? updated : r));
    globalLastUpdatedId = updated.id;

    if (globalRegisteredHelper) {
      await storage.setItem(
        STORAGE_KEYS.recordsKey(globalRegisteredHelper.uniqueId),
        JSON.stringify(globalRecords)
      );
    }

    notify();

    setTimeout(() => {
      if (globalLastUpdatedId === updated.id) {
        globalLastUpdatedId = null;
        notify();
      }
    }, 3500);

    return { actionType: 'updated', record: updated };
  } else {
    // If Not Matched: Insert a new row with the spoken column values and sensible defaults for any omitted columns
    const id = 'REC-' + (Date.now() % 100000).toString().padStart(4, '0');
    const newRecord: PatientRecord = {
      id,
      date: activeDate,
      patientName: targetName && targetName.toLowerCase() !== 'beneficiary' ? targetName : 'Beneficiary',
      mobileNumber: (params.mobileNumber && params.mobileNumber !== '—') ? params.mobileNumber : '—',
      age: (params.age && params.age !== '—') ? params.age : '—',
      symptoms: (params.symptoms && params.symptoms.trim()) ? params.symptoms : 'Routine community health checkup',
      action: (params.action && params.action.trim()) ? params.action : 'Provided health guidance & scheduled follow-up',
      priority: params.priority || 'ROUTINE',
      updatedAt: Date.now(),
    };

    globalRecords = [newRecord, ...globalRecords];
    globalLastUpdatedId = newRecord.id;

    if (globalRegisteredHelper) {
      await storage.setItem(
        STORAGE_KEYS.recordsKey(globalRegisteredHelper.uniqueId),
        JSON.stringify(globalRecords)
      );
    }

    notify();

    setTimeout(() => {
      if (globalLastUpdatedId === newRecord.id) {
        globalLastUpdatedId = null;
        notify();
      }
    }, 3500);

    return { actionType: 'created', record: newRecord };
  }
};

/**
 * Compound Voice Edit: Matches existing record in-place if either Mobile Number matches or Patient Name matches.
 * Returns a new array reference (globalRecords.map(...)) so UI updates immediately without creating duplicates.
 */
const compoundUpdateRecord = async (
  targetName: string,
  targetMobile: string | undefined,
  updates: Partial<PatientRecord>
): Promise<{ found: boolean; record?: PatientRecord }> => {
  const nameClean = targetName.trim().toLowerCase();
  const mobileDigits = (targetMobile || updates.mobileNumber || '').replace(/\D/g, '');
  const activeDate = updates.date || globalSelectedDate;

  let matchIdx = -1;

  // 1. Match by Mobile Number if provided (digits only, at least 7 digits)
  if (mobileDigits.length >= 7) {
    // Check records on selectedDate first
    matchIdx = globalRecords.findIndex((r) => {
      const rDigits = (r.mobileNumber || '').replace(/\D/g, '');
      const sameDate = !r.date || r.date === activeDate;
      return sameDate && rDigits.length >= 7 && (rDigits.includes(mobileDigits) || mobileDigits.includes(rDigits));
    });

    // Fallback: check across all dates
    if (matchIdx === -1) {
      matchIdx = globalRecords.findIndex((r) => {
        const rDigits = (r.mobileNumber || '').replace(/\D/g, '');
        return rDigits.length >= 7 && (rDigits.includes(mobileDigits) || mobileDigits.includes(rDigits));
      });
    }
  }

  // 2. Match by Patient Name (case-insensitive) if mobile was omitted or not matched
  if (matchIdx === -1 && nameClean && nameClean !== 'beneficiary' && nameClean.length >= 2) {
    // Check records on selectedDate first
    matchIdx = globalRecords.findIndex((r) => {
      const rName = (r.patientName || '').toLowerCase().trim();
      const sameDate = !r.date || r.date === activeDate;
      return (
        sameDate &&
        rName !== 'beneficiary' &&
        (rName === nameClean || rName.includes(nameClean) || nameClean.includes(rName))
      );
    });

    // Fallback: check across all dates
    if (matchIdx === -1) {
      matchIdx = globalRecords.findIndex((r) => {
        const rName = (r.patientName || '').toLowerCase().trim();
        return (
          rName !== 'beneficiary' &&
          (rName === nameClean || rName.includes(nameClean) || nameClean.includes(rName))
        );
      });
    }
  }

  if (matchIdx !== -1) {
    const existing = globalRecords[matchIdx];

    // Replace "Beneficiary" or older name with newly spoken patientName
    const resolvedName =
      targetName && targetName.trim().toLowerCase() !== 'beneficiary'
        ? targetName.trim()
        : updates.patientName && updates.patientName.trim().toLowerCase() !== 'beneficiary'
        ? updates.patientName.trim()
        : existing.patientName;

    const resolvedMobile =
      mobileDigits.length >= 7
        ? (targetMobile || updates.mobileNumber || existing.mobileNumber)
        : existing.mobileNumber;

    const resolvedAge =
      updates.age && updates.age !== '—'
        ? updates.age
        : existing.age;

    const resolvedSymptoms =
      updates.symptoms && updates.symptoms.trim() && updates.symptoms !== 'Routine checkup'
        ? updates.symptoms
        : existing.symptoms;

    const resolvedAction =
      updates.action && updates.action.trim() && updates.action !== 'Provided counseling'
        ? updates.action
        : existing.action;

    const resolvedPriority = updates.priority || existing.priority;

    const updated: PatientRecord = {
      ...existing,
      ...updates,
      patientName: resolvedName,
      mobileNumber: resolvedMobile,
      age: resolvedAge,
      symptoms: resolvedSymptoms,
      action: resolvedAction,
      priority: resolvedPriority,
      updatedAt: Date.now(),
    };

    // Return new array reference in-place (records.map)
    globalRecords = globalRecords.map((r, idx) => (idx === matchIdx ? updated : r));
    globalLastUpdatedId = updated.id;

    if (globalRegisteredHelper) {
      await storage.setItem(
        STORAGE_KEYS.recordsKey(globalRegisteredHelper.uniqueId),
        JSON.stringify(globalRecords)
      );
    }

    notify();

    // Clear yellow flash highlight after 3.5s
    setTimeout(() => {
      if (globalLastUpdatedId === updated.id) {
        globalLastUpdatedId = null;
        notify();
      }
    }, 3500);

    return { found: true, record: updated };
  }

  return { found: false };
};

/**
 * Strict in-place record update by matched ID.
 * Replaces the existing record in-place via globalRecords.map(...) preserving all untouched columns.
 * NEVER creates or appends duplicate rows.
 */
const updateRecordById = async (
  id: string,
  updates: Partial<PatientRecord>
): Promise<PatientRecord | null> => {
  const matchIdx = globalRecords.findIndex((r) => r.id === id);
  if (matchIdx === -1) {
    return null;
  }

  const existing = globalRecords[matchIdx];

  const updated: PatientRecord = {
    ...existing,
    patientName:
      updates.patientName && updates.patientName.trim() && updates.patientName.toLowerCase() !== 'beneficiary'
        ? updates.patientName.trim()
        : existing.patientName,
    mobileNumber:
      updates.mobileNumber && updates.mobileNumber !== '—' && updates.mobileNumber.trim()
        ? updates.mobileNumber.trim()
        : existing.mobileNumber,
    age:
      updates.age !== undefined && updates.age !== null && String(updates.age).trim() !== '' && String(updates.age) !== '—'
        ? String(updates.age).trim()
        : existing.age,
    symptoms:
      updates.symptoms && updates.symptoms.trim()
        ? updates.symptoms.trim()
        : existing.symptoms,
    action:
      updates.action && updates.action.trim()
        ? updates.action.trim()
        : existing.action,
    priority: updates.priority || existing.priority,
    date: updates.date || existing.date,
    updatedAt: Date.now(),
  };

  // Strict in-place replacement: map-and-replace by ID
  globalRecords = globalRecords.map((r) => (r.id === id ? updated : r));
  globalLastUpdatedId = id;

  if (globalRegisteredHelper) {
    await storage.setItem(
      STORAGE_KEYS.recordsKey(globalRegisteredHelper.uniqueId),
      JSON.stringify(globalRecords)
    );
  }

  notify();

  // Highlight flash in UI for 3.5 seconds
  setTimeout(() => {
    if (globalLastUpdatedId === id) {
      globalLastUpdatedId = null;
      notify();
    }
  }, 3500);

  // Background sync to backend if online
  try {
    fetch(`http://127.0.0.1:8000/api/patients/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    }).catch(() => {});
  } catch {}

  return updated;
};

/**
 * Deletes a patient record
 */
const deleteRecord = async (id: string) => {
  globalRecords = globalRecords.filter((r) => r.id !== id);
  if (globalRegisteredHelper) {
    await storage.setItem(
      STORAGE_KEYS.recordsKey(globalRegisteredHelper.uniqueId),
      JSON.stringify(globalRecords)
    );
  }
  notify();
};

export interface HashaStoreState {
  registeredHelper: AshaHelper | null;
  isRegistered: boolean;
  isLoggedIn: boolean;
  isLoaded: boolean;
  records: PatientRecord[];
  activeTab: 'voice' | 'records';
  selectedDate: string;
  lastUpdatedId: string | null;
  registerHelper: (data: {
    fullName: string;
    uniqueId: string;
    mobileNumber: string;
    preferredLang?: string;
    primaryLang?: string;
  }) => Promise<boolean>;
  updateHelperProfile: (updates: {
    fullName?: string;
    preferredLang?: string;
    primaryLang?: string;
    mobileNumber?: string;
  }) => Promise<boolean>;
  loginWithId: (enteredId: string) => Promise<boolean>;
  logout: () => Promise<void>;
  resetDeviceRegistration: () => Promise<void>;
  setActiveTab: (tab: 'voice' | 'records') => void;
  setSelectedDate: (date: string) => void;
  getAvailableDates: () => string[];
  getFilteredRecords: () => PatientRecord[];
  getRecordsForDate: (date: string) => PatientRecord[];
  addRecord: (data: Omit<PatientRecord, 'id' | 'updatedAt' | 'date'> & { date?: string }) => Promise<string>;
  compoundUpdateRecord: (
    targetName: string,
    targetMobile: string | undefined,
    updates: Partial<PatientRecord>
  ) => Promise<{ found: boolean; record?: PatientRecord }>;
  saveOrUpdateRecord: (
    params: SaveOrUpdateRecordParams
  ) => Promise<{ actionType: 'updated' | 'created'; record: PatientRecord }>;
  updateRecordById: (
    id: string,
    updates: Partial<PatientRecord>
  ) => Promise<PatientRecord | null>;
  deleteRecord: (id: string) => Promise<void>;
}

export function useHashaStore(): HashaStoreState {
  const [, setTick] = useState(0);

  useEffect(() => {
    const update = () => setTick((t) => t + 1);
    listeners.add(update);
    return () => {
      listeners.delete(update);
    };
  }, []);

  return useHashaStore.getState();
}

/**
 * Static getState() reader to always read fresh store state without stale React closures
 */
useHashaStore.getState = (): HashaStoreState => ({
  registeredHelper: globalRegisteredHelper,
  isRegistered: !!globalRegisteredHelper,
  isLoggedIn: globalIsLoggedIn,
  isLoaded: globalIsLoaded,
  records: globalRecords,
  activeTab: globalActiveTab,
  selectedDate: globalSelectedDate,
  lastUpdatedId: globalLastUpdatedId,
  registerHelper,
  updateHelperProfile,
  loginWithId,
  logout,
  resetDeviceRegistration,
  setActiveTab,
  setSelectedDate,
  getAvailableDates,
  getFilteredRecords,
  getRecordsForDate,
  addRecord,
  compoundUpdateRecord,
  saveOrUpdateRecord,
  updateRecordById,
  deleteRecord,
});
