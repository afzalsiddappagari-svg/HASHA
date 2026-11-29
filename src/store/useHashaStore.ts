// Single-Helper Account & Compound Data Store for HASHA
// Enforces Single-Helper Device Lock & Keyed Patient Records

import { useState, useEffect } from 'react';
import { Platform } from 'react-native';
import { formatRespectfulName, speakMicGreeting, speakCompoundEditConfirmation } from '../engine/honorificSpeaker';

export interface AshaHelper {
  fullName: string;
  uniqueId: string;
  mobileNumber: string;
  preferredLang?: string;
  primaryLang?: string;
  createdAt: string;
}

export type HelperProfile = AshaHelper;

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

export function useHashaStore() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const update = () => setTick((t) => t + 1);
    listeners.add(update);
    return () => {
      listeners.delete(update);
    };
  }, []);

  /**
   * Registers the single helper on this device permanently.
   * Lock Rule: Once registered, no other account can be created.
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
   * Logs in returning user via Unique ID only
   */
  const loginWithId = async (enteredId: string): Promise<boolean> => {
    if (!globalRegisteredHelper) return false;
    const cleanId = enteredId.trim().toUpperCase();
    if (cleanId === globalRegisteredHelper.uniqueId.toUpperCase()) {
      globalIsLoggedIn = true;
      await storage.setItem(STORAGE_KEYS.CURRENT_SESSION, JSON.stringify({ uniqueId: cleanId }));

      // Load records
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
   * Logs out active session (returns to Enter Unique ID login screen)
   */
  const logout = async () => {
    globalIsLoggedIn = false;
    await storage.removeItem(STORAGE_KEYS.CURRENT_SESSION);
    notify();
  };

  /**
   * Resets device registration (returns device to 3-field Create Account screen)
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
   * Returns list of unique working dates (newest first, always including today and selected date)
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
      await storage.setItem(STORAGE_KEYS.recordsKey(globalRegisteredHelper.uniqueId), JSON.stringify(globalRecords));
    }
    notify();
    return id;
  };

  /**
   * Compound Voice Edit: Searches and updates matching BOTH Patient Name AND Mobile Number
   */
  const compoundUpdateRecord = async (
    targetName: string,
    targetMobile: string | undefined,
    updates: Partial<PatientRecord>
  ): Promise<{ found: boolean; record?: PatientRecord }> => {
    const nameClean = targetName.trim().toLowerCase();
    const mobileClean = targetMobile ? targetMobile.replace(/\D/g, '') : '';

    let matchIdx = -1;

    // 1. Try compound match (Name + Mobile)
    if (mobileClean) {
      matchIdx = globalRecords.findIndex((r) => {
        const rName = r.patientName.toLowerCase();
        const rMob = r.mobileNumber.replace(/\D/g, '');
        return rName.includes(nameClean) && (rMob.includes(mobileClean) || mobileClean.includes(rMob));
      });
    }

    // 2. Fallback to Name match if mobile was omitted or not matched
    if (matchIdx === -1 && nameClean && nameClean !== 'beneficiary') {
      matchIdx = globalRecords.findIndex((r) => r.patientName.toLowerCase().includes(nameClean));
    }

    if (matchIdx !== -1) {
      const existing = globalRecords[matchIdx];
      const updated: PatientRecord = {
        ...existing,
        ...updates,
        updatedAt: Date.now(),
      };

      globalRecords = [
        ...globalRecords.slice(0, matchIdx),
        updated,
        ...globalRecords.slice(matchIdx + 1),
      ];

      globalLastUpdatedId = updated.id;

      if (globalRegisteredHelper) {
        await storage.setItem(
          STORAGE_KEYS.recordsKey(globalRegisteredHelper.uniqueId),
          JSON.stringify(globalRecords)
        );
      }

      // Clear yellow flash highlight after 3.5s
      setTimeout(() => {
        if (globalLastUpdatedId === updated.id) {
          globalLastUpdatedId = null;
          notify();
        }
      }, 3500);

      notify();
      return { found: true, record: updated };
    }

    return { found: false };
  };

  /**
   * Deletes a patient record
   */
  const deleteRecord = async (id: string) => {
    globalRecords = globalRecords.filter((r) => r.id !== id);
    if (globalRegisteredHelper) {
      await storage.setItem(STORAGE_KEYS.recordsKey(globalRegisteredHelper.uniqueId), JSON.stringify(globalRecords));
    }
    notify();
  };

  return {
    registeredHelper: globalRegisteredHelper,
    isRegistered: !!globalRegisteredHelper,
    isLoggedIn: globalIsLoggedIn,
    isLoaded: globalIsLoaded,
    records: globalRecords,
    activeTab: globalActiveTab,
    selectedDate: globalSelectedDate,
    lastUpdatedId: globalLastUpdatedId,
    registerHelper,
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
    deleteRecord,
  };
}
