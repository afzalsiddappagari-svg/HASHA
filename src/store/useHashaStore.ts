import { useState, useEffect } from 'react';
import { Platform } from 'react-native';
import {
  RegionalLangCode,
  formatRespectfulName,
  speakVoiceFeedback,
  audioPrompts,
  setSpeechMuteState,
  getSpeechMuteState,
} from '../engine/honorificSpeaker';

export interface AshaWorker {
  name: string;
  ashaId: string;
  ward: string;
  phc: string;
  preferredLang?: RegionalLangCode;
  pin?: string;
  lastActive?: number;
}

export type HealthCategory =
  | 'Maternal (ANC)'
  | 'Child Care'
  | 'General Fever'
  | 'NCD / BP-Sugar'
  | 'General / Other';

export type PriorityLevel = 'HIGH RISK' | 'Routine' | 'Follow-up';

export interface VisitRecord {
  id: string;
  date: string;
  houseNo: string;
  patientName: string;
  age: string;
  category: HealthCategory;
  symptoms: string;
  action: string;
  priority: PriorityLevel;
}

export interface AppNotification {
  type: 'success' | 'alert' | 'info';
  title: string;
  message: string;
  timestamp: number;
}

const STORAGE_KEYS = {
  ACTIVE_WORKER: '@hasha_active_worker',
  WORKERS_INDEX: '@hasha_workers_index',
  SPEECH_MUTED: '@hasha_speech_muted',
  profileKey: (ashaId: string) => `@hasha_profile_${ashaId.toUpperCase()}`,
  recordsKey: (ashaId: string) => `@hasha_records_${ashaId.toUpperCase()}`,
};

// Cross-platform storage helper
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

// Seed records for demo worker Padma Rani
export const INITIAL_VISITS: VisitRecord[] = [
  {
    id: 'VISIT-101',
    date: '2026-11-28',
    houseNo: 'House 31',
    patientName: 'Anitha',
    age: '24',
    category: 'Maternal (ANC)',
    symptoms: '8 months pregnant, pedal edema (kaallu vaapu / severe foot swelling) & elevated BP',
    action: 'Referred to Primary Health Centre (PHC) immediately for preeclampsia evaluation',
    priority: 'HIGH RISK',
  },
  {
    id: 'VISIT-102',
    date: '2026-11-28',
    houseNo: 'House 19',
    patientName: 'Sunita Devi',
    age: '25',
    category: 'Maternal (ANC)',
    symptoms: '6 months pregnant, mild dizziness and fatigue, pale conjunctiva',
    action: 'Provided Iron-Folic Acid tablets (IFA) & dietary counseling',
    priority: 'Routine',
  },
  {
    id: 'VISIT-103',
    date: '2026-11-28',
    houseNo: 'House 18',
    patientName: 'Kavitha',
    age: '28',
    category: 'Maternal (ANC)',
    symptoms: '4 months pregnant ANC routine check, no warning symptoms, fetal heart regular',
    action: 'Supplied Calcium & Folic Acid tablets, recorded BP 118/76',
    priority: 'Routine',
  },
  {
    id: 'VISIT-104',
    date: '2026-11-28',
    houseNo: 'House 42',
    patientName: 'Ramesh Kumar',
    age: '58',
    category: 'NCD / BP-Sugar',
    symptoms: 'Hypertension & Type-2 diabetes follow-up, occasional morning dizziness',
    action: 'Monitored BP (142/88), advised low-sodium diet and daily walking',
    priority: 'Routine',
  },
  {
    id: 'VISIT-105',
    date: '2026-11-28',
    houseNo: 'House 07',
    patientName: 'Baby Aarav',
    age: '1',
    category: 'Child Care',
    symptoms: 'Mild fever (99.8°F), teething restlessness, mild loose watery stools',
    action: 'Administered Zinc syrup & distributed 2 ORS sachets with usage instructions',
    priority: 'Follow-up',
  },
];

export const DEMO_WORKER: AshaWorker = {
  name: 'Padma Rani',
  ashaId: 'ASHA-1042',
  ward: 'Ward 4',
  phc: 'Rural PHC',
  preferredLang: 'te',
  pin: '1042',
  lastActive: Date.now(),
};

interface GlobalState {
  worker: AshaWorker | null;
  workersList: AshaWorker[];
  visits: VisitRecord[];
  isLoaded: boolean;
  recentlyUpdatedId: string | null;
  searchQuery: string;
  filterCategory: string;
  notification: AppNotification | null;
  speechMuted: boolean;
}

let state: GlobalState = {
  worker: null,
  workersList: [DEMO_WORKER],
  visits: INITIAL_VISITS,
  isLoaded: false,
  recentlyUpdatedId: null,
  searchQuery: '',
  filterCategory: 'ALL',
  notification: null,
  speechMuted: false,
};

const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

// Initialize persistent state from storage
async function initStore() {
  if (state.isLoaded) return;
  try {
    // 1. Load Workers Index
    const storedWorkers = await storage.getItem(STORAGE_KEYS.WORKERS_INDEX);
    if (storedWorkers) {
      const parsedWorkers = JSON.parse(storedWorkers);
      if (Array.isArray(parsedWorkers) && parsedWorkers.length > 0) {
        state.workersList = parsedWorkers;
      }
    } else {
      // Save demo worker to index
      await storage.setItem(STORAGE_KEYS.WORKERS_INDEX, JSON.stringify([DEMO_WORKER]));
    }

    // 2. Load Speech Mute preference
    const storedMute = await storage.getItem(STORAGE_KEYS.SPEECH_MUTED);
    if (storedMute !== null) {
      state.speechMuted = storedMute === 'true';
      setSpeechMuteState(state.speechMuted);
    }

    // 3. Load Active Worker
    const storedWorker = await storage.getItem(STORAGE_KEYS.ACTIVE_WORKER);
    if (storedWorker) {
      state.worker = JSON.parse(storedWorker);
    }

    // 4. Load Records for active worker
    const activeAshaId = state.worker?.ashaId || DEMO_WORKER.ashaId;
    const recordsKey = STORAGE_KEYS.recordsKey(activeAshaId);
    const storedVisits = await storage.getItem(recordsKey);

    if (storedVisits) {
      const parsedVisits = JSON.parse(storedVisits);
      if (Array.isArray(parsedVisits)) {
        state.visits = parsedVisits;
      }
    } else if (activeAshaId === DEMO_WORKER.ashaId) {
      state.visits = INITIAL_VISITS;
      await storage.setItem(recordsKey, JSON.stringify(INITIAL_VISITS));
    } else {
      state.visits = [];
    }
  } catch (err) {
    console.warn('initStore error:', err);
  } finally {
    state.isLoaded = true;
    notify();
  }
}

if (typeof window !== 'undefined' || Platform.OS !== 'web') {
  initStore();
}

export const useHashaStore = () => {
  const [, setTick] = useState(0);

  useEffect(() => {
    const onChange = () => setTick((t) => t + 1);
    listeners.add(onChange);
    if (!state.isLoaded) {
      initStore();
    }
    return () => {
      listeners.delete(onChange);
    };
  }, []);

  // Save worker list helper
  const persistWorkersList = async (list: AshaWorker[]) => {
    state.workersList = list;
    await storage.setItem(STORAGE_KEYS.WORKERS_INDEX, JSON.stringify(list));
    notify();
  };

  // Switch / Load dedicated per-employee records
  const loadWorkerRecords = async (ashaId: string): Promise<VisitRecord[]> => {
    const recordsKey = STORAGE_KEYS.recordsKey(ashaId);
    const stored = await storage.getItem(recordsKey);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      } catch {}
    }
    if (ashaId.toUpperCase() === DEMO_WORKER.ashaId) {
      await storage.setItem(recordsKey, JSON.stringify(INITIAL_VISITS));
      return INITIAL_VISITS;
    }
    return [];
  };

  // First-Time Voice Onboarding
  const onboardWorker = async (
    name: string,
    ashaId: string,
    ward: string,
    phc: string,
    pin: string,
    preferredLang: RegionalLangCode = 'te'
  ): Promise<boolean> => {
    if (!name.trim() || !ashaId.trim()) return false;

    const cleanId = ashaId.trim().toUpperCase();
    const newWorker: AshaWorker = {
      name: name.trim(),
      ashaId: cleanId,
      ward: ward.trim() || 'Ward 1',
      phc: phc.trim() || 'Community PHC',
      preferredLang,
      pin: pin.trim() || '1234',
      lastActive: Date.now(),
    };

    // Update or prepend to workers index
    const existingIndex = state.workersList.findIndex((w) => w.ashaId === cleanId);
    let updatedList: AshaWorker[];
    if (existingIndex >= 0) {
      updatedList = [...state.workersList];
      updatedList[existingIndex] = newWorker;
    } else {
      updatedList = [newWorker, ...state.workersList];
    }
    await persistWorkersList(updatedList);

    // Set active worker and load her isolated records
    state.worker = newWorker;
    await storage.setItem(STORAGE_KEYS.ACTIVE_WORKER, JSON.stringify(newWorker));
    await storage.setItem(STORAGE_KEYS.profileKey(cleanId), JSON.stringify(newWorker));

    const records = await loadWorkerRecords(cleanId);
    state.visits = records;

    // Speak respectful welcome greeting
    const welcomeSpeech = audioPrompts.welcome(newWorker.name, newWorker.preferredLang);
    speakVoiceFeedback(welcomeSpeech, newWorker.preferredLang);

    notify();
    return true;
  };

  // Returning Login via Profile Card / PIN
  const loginWithWorker = async (targetWorker: AshaWorker, enteredPin: string): Promise<boolean> => {
    if (targetWorker.pin && enteredPin.trim() !== targetWorker.pin) {
      return false;
    }

    const updatedWorker = { ...targetWorker, lastActive: Date.now() };
    state.worker = updatedWorker;
    await storage.setItem(STORAGE_KEYS.ACTIVE_WORKER, JSON.stringify(updatedWorker));
    await storage.setItem(STORAGE_KEYS.profileKey(targetWorker.ashaId), JSON.stringify(updatedWorker));

    // Update in workers list
    const updatedList = state.workersList.map((w) => (w.ashaId === targetWorker.ashaId ? updatedWorker : w));
    await persistWorkersList(updatedList);

    // Load isolated records
    const records = await loadWorkerRecords(targetWorker.ashaId);
    state.visits = records;

    // Spoken respectful confirmation
    const welcomeSpeech = audioPrompts.welcome(updatedWorker.name, updatedWorker.preferredLang);
    speakVoiceFeedback(welcomeSpeech, updatedWorker.preferredLang);

    notify();
    return true;
  };

  // Voice Lookup: worker says "Open Padma" or "Kavitha"
  const voiceLookupWorker = (spokenQuery: string): AshaWorker | null => {
    const clean = spokenQuery.toLowerCase().replace(/^(open|login|asha|switch\s*to)\s*/i, '').trim();
    if (!clean) return null;

    const matched = state.workersList.find(
      (w) =>
        w.name.toLowerCase().includes(clean) ||
        clean.includes(w.name.toLowerCase().split(' ')[0]) ||
        w.ashaId.toLowerCase() === clean
    );
    return matched || null;
  };

  // Instant Demo Login (Padma Rani • ASHA-1042)
  const demoLogin = async () => {
    state.worker = DEMO_WORKER;
    await storage.setItem(STORAGE_KEYS.ACTIVE_WORKER, JSON.stringify(DEMO_WORKER));
    await storage.setItem(STORAGE_KEYS.profileKey(DEMO_WORKER.ashaId), JSON.stringify(DEMO_WORKER));

    // Ensure demo worker in list
    if (!state.workersList.find((w) => w.ashaId === DEMO_WORKER.ashaId)) {
      await persistWorkersList([DEMO_WORKER, ...state.workersList]);
    }

    const records = await loadWorkerRecords(DEMO_WORKER.ashaId);
    state.visits = records.length > 0 ? records : INITIAL_VISITS;

    // Speak respectful welcome
    const welcomeSpeech = audioPrompts.welcome(DEMO_WORKER.name, DEMO_WORKER.preferredLang);
    speakVoiceFeedback(welcomeSpeech, DEMO_WORKER.preferredLang);

    notify();
  };

  const logout = async () => {
    state.worker = null;
    await storage.removeItem(STORAGE_KEYS.ACTIVE_WORKER);
    notify();
  };

  // Toggle Speech Mute
  const toggleSpeechMute = async () => {
    state.speechMuted = !state.speechMuted;
    setSpeechMuteState(state.speechMuted);
    await storage.setItem(STORAGE_KEYS.SPEECH_MUTED, String(state.speechMuted));
    notify();
  };

  // Add Visit into active worker's isolated bucket
  const addVisit = (newVisit: Omit<VisitRecord, 'id' | 'date'> & { date?: string }): string => {
    const id = `VISIT-${Date.now().toString().slice(-4)}`;
    const today = new Date().toISOString().split('T')[0];
    const record: VisitRecord = {
      id,
      date: newVisit.date || today,
      houseNo: newVisit.houseNo || 'Unassigned',
      patientName: newVisit.patientName || 'Anonymous Patient',
      age: String(newVisit.age || '—'),
      category: newVisit.category || 'General / Other',
      symptoms: newVisit.symptoms || 'General field checkup',
      action: newVisit.action || 'Routine checkup completed',
      priority: newVisit.priority || 'Routine',
    };

    const newVisits = [record, ...state.visits];
    state.visits = newVisits;
    state.recentlyUpdatedId = id;

    const activeAshaId = state.worker?.ashaId || DEMO_WORKER.ashaId;
    storage.setItem(STORAGE_KEYS.recordsKey(activeAshaId), JSON.stringify(newVisits));

    // Culturally respectful spoken confirmation aloud!
    const workerName = state.worker?.name || DEMO_WORKER.name;
    const workerLang = state.worker?.preferredLang || 'te';
    const speech = audioPrompts.visitAdded(
      workerName,
      record.patientName,
      record.houseNo,
      record.priority === 'HIGH RISK',
      workerLang
    );
    speakVoiceFeedback(speech, workerLang);

    setTimeout(() => {
      if (state.recentlyUpdatedId === id) {
        state.recentlyUpdatedId = null;
        notify();
      }
    }, 2500);

    notify();
    return id;
  };

  // Update Visit in active worker's isolated bucket
  const updateVisit = (id: string, updates: Partial<VisitRecord>): boolean => {
    const index = state.visits.findIndex((v) => v.id === id);
    if (index === -1) return false;

    const existing = state.visits[index];
    const updated: VisitRecord = {
      ...existing,
      ...updates,
      id: existing.id,
    };

    const newVisits = [...state.visits];
    newVisits[index] = updated;
    state.visits = newVisits;
    state.recentlyUpdatedId = id;

    const activeAshaId = state.worker?.ashaId || DEMO_WORKER.ashaId;
    storage.setItem(STORAGE_KEYS.recordsKey(activeAshaId), JSON.stringify(newVisits));

    setTimeout(() => {
      if (state.recentlyUpdatedId === id) {
        state.recentlyUpdatedId = null;
        notify();
      }
    }, 2500);

    notify();
    return true;
  };

  // Hands-free Voice Editing
  const updateVisitByNameOrHouse = (
    query: string,
    updates: Partial<VisitRecord>
  ): { found: boolean; id?: string; name?: string; summary?: string } => {
    const cleanQuery = query.trim().toLowerCase().replace(/^(house|inti|ghar|veedu|mane)\s*/i, '');

    const found = state.visits.find((v) => {
      const vName = v.patientName.toLowerCase();
      const vHouse = v.houseNo.toLowerCase().replace(/^(house|inti|ghar|veedu|mane)\s*/i, '');
      return (
        vName.includes(cleanQuery) ||
        cleanQuery.includes(vName) ||
        vHouse === cleanQuery ||
        v.houseNo.toLowerCase().includes(cleanQuery)
      );
    });

    if (!found) {
      return { found: false };
    }

    updateVisit(found.id, updates);

    // Build spoken field summary (e.g. "age to 29 and house to 24")
    const fields: string[] = [];
    if (updates.age) fields.push(`age to ${updates.age}`);
    if (updates.houseNo) fields.push(`house to ${updates.houseNo}`);
    if (updates.priority) fields.push(`priority to ${updates.priority}`);
    const summary = fields.join(' and ') || 'details';

    // Speak confirmation aloud
    const workerName = state.worker?.name || DEMO_WORKER.name;
    const workerLang = state.worker?.preferredLang || 'te';
    const speech = audioPrompts.voiceEditApplied(workerName, found.patientName, summary, workerLang);
    speakVoiceFeedback(speech, workerLang);

    return { found: true, id: found.id, name: found.patientName, summary };
  };

  const deleteVisit = (id: string) => {
    const newVisits = state.visits.filter((v) => v.id !== id);
    state.visits = newVisits;
    const activeAshaId = state.worker?.ashaId || DEMO_WORKER.ashaId;
    storage.setItem(STORAGE_KEYS.recordsKey(activeAshaId), JSON.stringify(newVisits));
    notify();
  };

  const resetToSeed = () => {
    state.visits = INITIAL_VISITS;
    const activeAshaId = state.worker?.ashaId || DEMO_WORKER.ashaId;
    storage.setItem(STORAGE_KEYS.recordsKey(activeAshaId), JSON.stringify(INITIAL_VISITS));
    notify();
  };

  const setRecentlyUpdatedId = (id: string | null) => {
    state.recentlyUpdatedId = id;
    notify();
  };

  const setSearchQuery = (query: string) => {
    state.searchQuery = query;
    notify();
  };

  const setFilterCategory = (category: string) => {
    state.filterCategory = category;
    notify();
  };

  const setNotification = (notification: AppNotification | null) => {
    state.notification = notification;
    notify();
  };

  // Filtered visits
  const filteredVisits = state.visits.filter((v) => {
    const matchesSearch =
      !state.searchQuery ||
      v.patientName.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
      v.houseNo.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
      v.symptoms.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
      v.action.toLowerCase().includes(state.searchQuery.toLowerCase());

    const matchesCat = state.filterCategory === 'ALL' || v.category === state.filterCategory;

    return matchesSearch && matchesCat;
  });

  const highRiskCount = state.visits.filter((v) => v.priority === 'HIGH RISK').length;
  const todayVisitsCount = state.visits.length;

  // Culturally respectful formatted display name
  const respectfulWorkerName = state.worker
    ? formatRespectfulName(state.worker.name, state.worker.preferredLang)
    : 'Padma garu';

  return {
    worker: state.worker,
    workersList: state.workersList,
    respectfulWorkerName,
    isLoggedIn: !!state.worker,
    isLoaded: state.isLoaded,
    visits: state.visits,
    filteredVisits,
    recentlyUpdatedId: state.recentlyUpdatedId,
    highRiskCount,
    todayVisitsCount,
    searchQuery: state.searchQuery,
    filterCategory: state.filterCategory,
    notification: state.notification,
    speechMuted: state.speechMuted,
    onboardWorker,
    loginWithWorker,
    voiceLookupWorker,
    demoLogin,
    logout,
    toggleSpeechMute,
    addVisit,
    updateVisit,
    updateVisitByNameOrHouse,
    deleteVisit,
    resetToSeed,
    setRecentlyUpdatedId,
    setSearchQuery,
    setFilterCategory,
    setNotification,
  };
};
