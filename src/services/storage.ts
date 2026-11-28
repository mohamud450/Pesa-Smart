import { DEFAULT_MPESA_TARIFF } from '../data/mpesaTariffs';
import { AppSettings, HistoryRecord, MpesaTariffConfig } from '../types';

const DB_NAME = 'pesa_smart_db';
const DB_VERSION = 1;
const STORE_HISTORY = 'history';
const STORE_KV = 'kv';

const LS_SETTINGS_KEY = 'pesa_smart_settings_v1';
const LS_HISTORY_KEY = 'pesa_smart_history_v1';
const LS_TARIFF_KEY = 'pesa_smart_mpesa_tariff_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'en',
  businessName: '',
  currencyDisplay: 'KES',
  darkMode: false,
  vatRate: '16',
  vatEffectiveDate: '2024-01-01',
  hasSeenOnboarding: false,
};

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_HISTORY)) {
          db.createObjectStore(STORE_HISTORY, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_KV)) {
          db.createObjectStore(STORE_KV);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadSettings(): Promise<AppSettings> {
  try {
    const db = await openDatabase();
    if (db) {
      const val = await new Promise<AppSettings | null>((resolve) => {
        const tx = db.transaction(STORE_KV, 'readonly');
        const req = tx.objectStore(STORE_KV).get('settings');
        req.onsuccess = () => resolve((req.result as AppSettings) || null);
        req.onerror = () => resolve(null);
      });
      if (val) return { ...DEFAULT_SETTINGS, ...val };
    }
  } catch {
    // Fallback to localStorage
  }
  try {
    const raw = localStorage.getItem(LS_SETTINGS_KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    // Ignore
  }
  return DEFAULT_SETTINGS;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  try {
    localStorage.setItem(LS_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota errors
  }
  try {
    const db = await openDatabase();
    if (db) {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_KV, 'readwrite');
        tx.objectStore(STORE_KV).put(settings, 'settings');
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
  } catch {
    // Ignore
  }
}

export async function loadTariff(): Promise<MpesaTariffConfig> {
  try {
    const db = await openDatabase();
    if (db) {
      const val = await new Promise<MpesaTariffConfig | null>((resolve) => {
        const tx = db.transaction(STORE_KV, 'readonly');
        const req = tx.objectStore(STORE_KV).get('mpesaTariff');
        req.onsuccess = () => resolve((req.result as MpesaTariffConfig) || null);
        req.onerror = () => resolve(null);
      });
      if (val && val.categories) return val;
    }
  } catch {
    // Fallback
  }
  try {
    const raw = localStorage.getItem(LS_TARIFF_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MpesaTariffConfig;
      if (parsed && parsed.categories) return parsed;
    }
  } catch {
    // Ignore
  }
  return DEFAULT_MPESA_TARIFF;
}

export async function saveTariff(tariff: MpesaTariffConfig): Promise<void> {
  try {
    localStorage.setItem(LS_TARIFF_KEY, JSON.stringify(tariff));
  } catch {
    // Ignore
  }
  try {
    const db = await openDatabase();
    if (db) {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_KV, 'readwrite');
        tx.objectStore(STORE_KV).put(tariff, 'mpesaTariff');
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
  } catch {
    // Ignore
  }
}

export async function loadHistory(): Promise<HistoryRecord[]> {
  try {
    const db = await openDatabase();
    if (db) {
      const rows = await new Promise<HistoryRecord[]>((resolve) => {
        const tx = db.transaction(STORE_HISTORY, 'readonly');
        const req = tx.objectStore(STORE_HISTORY).getAll();
        req.onsuccess = () => resolve((req.result as HistoryRecord[]) || []);
        req.onerror = () => resolve([]);
      });
      if (rows.length > 0) {
        return rows.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
      }
    }
  } catch {
    // Fallback
  }
  try {
    const raw = localStorage.getItem(LS_HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as HistoryRecord[];
      return parsed.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    }
  } catch {
    // Ignore
  }
  return [];
}

export async function upsertHistoryRecord(record: HistoryRecord): Promise<void> {
  try {
    const existing = JSON.parse(localStorage.getItem(LS_HISTORY_KEY) || '[]') as HistoryRecord[];
    const idx = existing.findIndex((r) => r.id === record.id);
    if (idx >= 0) existing[idx] = record;
    else existing.unshift(record);
    localStorage.setItem(LS_HISTORY_KEY, JSON.stringify(existing.slice(0, 500)));
  } catch {
    // Ignore
  }
  try {
    const db = await openDatabase();
    if (db) {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_HISTORY, 'readwrite');
        tx.objectStore(STORE_HISTORY).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
  } catch {
    // Ignore
  }
}

export async function deleteHistoryRecord(id: string): Promise<void> {
  try {
    const existing = JSON.parse(localStorage.getItem(LS_HISTORY_KEY) || '[]') as HistoryRecord[];
    localStorage.setItem(
      LS_HISTORY_KEY,
      JSON.stringify(existing.filter((r) => r.id !== id))
    );
  } catch {
    // Ignore
  }
  try {
    const db = await openDatabase();
    if (db) {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_HISTORY, 'readwrite');
        tx.objectStore(STORE_HISTORY).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
  } catch {
    // Ignore
  }
}

export async function clearAllHistory(): Promise<void> {
  try {
    localStorage.removeItem(LS_HISTORY_KEY);
  } catch {
    // Ignore
  }
  try {
    const db = await openDatabase();
    if (db) {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_HISTORY, 'readwrite');
        tx.objectStore(STORE_HISTORY).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
  } catch {
    // Ignore
  }
}

export async function wipeAllLocalData(): Promise<void> {
  await clearAllHistory();
  try {
    localStorage.removeItem(LS_SETTINGS_KEY);
    localStorage.removeItem(LS_TARIFF_KEY);
  } catch {
    // Ignore
  }
  try {
    const db = await openDatabase();
    if (db) {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_KV, 'readwrite');
        tx.objectStore(STORE_KV).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
  } catch {
    // Ignore
  }
}
