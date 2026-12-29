// A tiny table store kept in the visitor's own browser. Nothing leaves the device.
const PREFIX = 'mm_db_';
const OWN_KEYS = /^(mm_|flashcard_review_)/;
const memory = new Map<string, string>(); // used when browser storage is blocked or full

export const CHANGE_EVENT = 'mm-change';

export interface Row {
  id: string;
  created_at: string;
  updated_at: string;
}

const announce = () => {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CHANGE_EVENT));
};

export const readJson = <T>(key: string, fallback: T): T => {
  const inMemory = memory.get(key);
  try {
    const raw = inMemory ?? localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

export const writeJson = (key: string, value: unknown): void => {
  const raw = JSON.stringify(value);
  try {
    localStorage.setItem(key, raw);
    memory.delete(key);
  } catch {
    memory.set(key, raw);
  }
  announce();
};

const removeKey = (key: string) => {
  memory.delete(key);
  try {
    localStorage.removeItem(key);
  } catch {
    // Storage is blocked, so only the in-memory copy existed.
  }
};

const uuid = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;

export type NewRow<T extends Row> = Omit<T, keyof Row> & Partial<Row>;

export const db = {
  all<T extends Row>(table: string): T[] {
    return readJson<T[]>(PREFIX + table, []);
  },

  get<T extends Row>(table: string, id: string): T | null {
    return db.all<T>(table).find((row) => row.id === id) ?? null;
  },

  insert<T extends Row>(table: string, value: NewRow<T>): T {
    const now = new Date().toISOString();
    const row = { id: uuid(), created_at: now, updated_at: now, ...value } as T;
    writeJson(PREFIX + table, [...db.all<T>(table), row]);
    return row;
  },

  update<T extends Row>(table: string, id: string, patch: Partial<T>): T {
    let updated: T | null = null;
    const rows = db.all<T>(table).map((row) => {
      if (row.id !== id) return row;
      updated = { ...row, ...patch, updated_at: new Date().toISOString() };
      return updated;
    });
    if (!updated) throw new Error('This item no longer exists.');
    writeJson(PREFIX + table, rows);
    return updated;
  },

  remove<T extends Row>(table: string, test: (row: T) => boolean): void {
    writeJson(PREFIX + table, db.all<T>(table).filter((row) => !test(row)));
  },
};

export const forget = (key: string): void => {
  removeKey(key);
  announce();
};

const ownKeys = (): string[] => {
  const keys = new Set(memory.keys());
  try {
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (key) keys.add(key);
    }
  } catch {
    // Storage is blocked.
  }
  return [...keys].filter((key) => OWN_KEYS.test(key));
};

/** Deletes everything MasteryMint has saved in this browser. */
export const eraseAll = (): void => {
  ownKeys().forEach(removeKey);
  announce();
};

export interface Backup {
  app: 'MasteryMint';
  version: 1;
  saved: string;
  data: Record<string, unknown>;
}

/** Everything saved in this browser, as one object to download. */
export const exportData = (): Backup => ({
  app: 'MasteryMint',
  version: 1,
  saved: new Date().toISOString(),
  data: Object.fromEntries(ownKeys().map((key) => [key, readJson<unknown>(key, null)])),
});

/** Replaces what is saved with a backup made by exportData. */
export const importData = (backup: unknown): void => {
  const value = backup as Partial<Backup> | null;
  if (!value || value.app !== 'MasteryMint' || typeof value.data !== 'object' || value.data === null) {
    throw new Error('This file isn’t a MasteryMint backup.');
  }
  const entries = Object.entries(value.data).filter(([key]) => OWN_KEYS.test(key));
  ownKeys().forEach(removeKey);
  entries.forEach(([key, item]) => writeJson(key, item));
  announce();
};

/** Local calendar day, e.g. 2026-12-29. */
export const dayKey = (date = new Date()): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** Counts one study action for today. */
export const recordActivity = (): void => {
  const today = dayKey();
  const days = readJson<string[]>('mm_activity', []);
  if (!days.includes(today)) writeJson('mm_activity', [...days, today]);
  const counts = readJson<Record<string, number>>('mm_activity_counts', {});
  writeJson('mm_activity_counts', { ...counts, [today]: (counts[today] ?? 0) + 1 });
};

/** Study actions per day. Days from before counts were kept show as 1. */
export const activityByDay = (): Record<string, number> => {
  const counts = readJson<Record<string, number>>('mm_activity_counts', {});
  readJson<string[]>('mm_activity', []).forEach((day) => {
    if (!counts[day]) counts[day] = 1;
  });
  return counts;
};

/** Consecutive days with study activity, ending today or yesterday. */
export const studyStreak = (days = readJson<string[]>('mm_activity', []), now = new Date()): number => {
  const studied = new Set(days);
  const cursor = new Date(now);
  if (!studied.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (studied.has(dayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
};
