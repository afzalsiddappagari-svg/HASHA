import { useState, useEffect } from 'react';
import { Platform } from 'react-native';

export interface AshaWorker {
  name: string;
  ashaId: string;
  ward: string;
  phc: string;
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
  WORKER: '@hasha_active_worker',
  VISITS: '@hasha_visits_register',
};

// Cross-platform storage helper
const storage = {
  async getItem(key: string): Promise<string | null> {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
      // Native fallback or AsyncStorage dynamic import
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
    } catch {
      // silent fail in memory
    }
  },
  async removeItem(key: string): Promise<void> {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
        return;
      }
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.removeItem(key);
    } catch {
      // silent fail
    }
  },
};

// Seed records for instant evaluation and hackathon demos
export const INITIAL_VISITS: VisitRecord[] = [
  {
    id: 'VISIT-101',
    date: '2026-11-28',
    houseNo: 'House 31',
    patientName: 'Anitha',
    age: '24',
    category: 'Maternal (ANC)',
    symptoms: '8 months pregnant, pedal edema (kaallu vaapu / foot swelling) & elevated BP',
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
};

// Global reactive state
interface GlobalState {
  worker: AshaWorker | null;
  visits: VisitRecord[];
  isLoaded: boolean;
  recentlyUpdatedId: string | null;
  searchQuery: string;
  filterCategory: string;
  notification: AppNotification | null;
}

let state: GlobalState = {
  worker: null,
  visits: INITIAL_VISITS,
  isLoaded: false,
  recentlyUpdatedId: null,
  searchQuery: '',
  filterCategory: 'ALL',
  notification: null,
};

const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

// Initialize persistent state from storage
async function initStore() {
  if (state.isLoaded) return;
  try {
    const storedWorker = await storage.getItem(STORAGE_KEYS.WORKER);
    if (storedWorker) {
      state.worker = JSON.parse(storedWorker);
    }
    const storedVisits = await storage.getItem(STORAGE_KEYS.VISITS);
    if (storedVisits) {
      const parsed = JSON.parse(storedVisits);
      if (Array.isArray(parsed) && parsed.length > 0) {
        state.visits = parsed;
      }
    }
  } catch {
    // fallback to defaults
  } finally {
    state.isLoaded = true;
    notify();
  }
}

// Auto init on module load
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

  const login = async (ashaId: string, pin: string): Promise<boolean> => {
    if (!ashaId || !pin) return false;
    const worker: AshaWorker = {
      name: ashaId.toLowerCase().includes('padma') || ashaId === 'ASHA-1042' ? 'Padma Rani' : `ASHA Worker (${ashaId})`,
      ashaId: ashaId.toUpperCase(),
      ward: 'Ward 4',
      phc: 'Primary Health Centre',
    };
    state.worker = worker;
    await storage.setItem(STORAGE_KEYS.WORKER, JSON.stringify(worker));
    notify();
    return true;
  };

  const registerWorker = async (name: string, ashaId: string, ward: string, phc: string, pin: string): Promise<boolean> => {
    if (!name || !ashaId || !pin) return false;
    const worker: AshaWorker = {
      name,
      ashaId: ashaId.toUpperCase(),
      ward: ward || 'Ward 1',
      phc: phc || 'Community PHC',
    };
    state.worker = worker;
    await storage.setItem(STORAGE_KEYS.WORKER, JSON.stringify(worker));
    notify();
    return true;
  };

  const demoLogin = async () => {
    state.worker = DEMO_WORKER;
    await storage.setItem(STORAGE_KEYS.WORKER, JSON.stringify(DEMO_WORKER));
    notify();
  };

  const logout = async () => {
    state.worker = null;
    await storage.removeItem(STORAGE_KEYS.WORKER);
    notify();
  };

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

    state.visits = [record, ...state.visits];
    state.recentlyUpdatedId = id;
    storage.setItem(STORAGE_KEYS.VISITS, JSON.stringify(state.visits));
    
    // Auto clear yellow flash after 2.5 seconds
    setTimeout(() => {
      if (state.recentlyUpdatedId === id) {
        state.recentlyUpdatedId = null;
        notify();
      }
    }, 2500);

    notify();
    return id;
  };

  const updateVisit = (id: string, updates: Partial<VisitRecord>): boolean => {
    const index = state.visits.findIndex((v) => v.id === id);
    if (index === -1) return false;

    const existing = state.visits[index];
    const updated: VisitRecord = {
      ...existing,
      ...updates,
      id: existing.id, // preserve ID
    };

    const newVisits = [...state.visits];
    newVisits[index] = updated;
    state.visits = newVisits;
    state.recentlyUpdatedId = id;
    storage.setItem(STORAGE_KEYS.VISITS, JSON.stringify(newVisits));

    setTimeout(() => {
      if (state.recentlyUpdatedId === id) {
        state.recentlyUpdatedId = null;
        notify();
      }
    }, 2500);

    notify();
    return true;
  };

  const updateVisitByNameOrHouse = (
    query: string,
    updates: Partial<VisitRecord>
  ): { found: boolean; id?: string; name?: string } => {
    const cleanQuery = query.trim().toLowerCase().replace(/^(house|inti|ghar)\s*/i, '');
    
    // Try exact or substring name match, or house match
    const found = state.visits.find((v) => {
      const vName = v.patientName.toLowerCase();
      const vHouse = v.houseNo.toLowerCase().replace(/^(house|inti|ghar)\s*/i, '');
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
    return { found: true, id: found.id, name: found.patientName };
  };

  const deleteVisit = (id: string) => {
    state.visits = state.visits.filter((v) => v.id !== id);
    storage.setItem(STORAGE_KEYS.VISITS, JSON.stringify(state.visits));
    notify();
  };

  const resetToSeed = () => {
    state.visits = INITIAL_VISITS;
    storage.setItem(STORAGE_KEYS.VISITS, JSON.stringify(INITIAL_VISITS));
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

    const matchesCat =
      state.filterCategory === 'ALL' || v.category === state.filterCategory;

    return matchesSearch && matchesCat;
  });

  const highRiskCount = state.visits.filter((v) => v.priority === 'HIGH RISK').length;
  const todayVisitsCount = state.visits.length;

  return {
    worker: state.worker,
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
    login,
    registerWorker,
    demoLogin,
    logout,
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
