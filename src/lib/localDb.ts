// A tiny table store kept in the visitor's own browser. Nothing leaves the device.
const PREFIX = 'mm_db_';
const memory = new Map<string, string>(); // used when browser storage is blocked or full

export interface Row {
  id: string;
  created_at: string;
  updated_at: string;
}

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

/** Deletes everything MasteryMint has saved in this browser. */
export const eraseAll = (): void => {
  memory.clear();
  try {
    Object.keys(localStorage)
      .filter((key) => /^(mm_|masterymint_|flashcard_review_|audio_progress_|study_time_|studyModuleQuizResults)/.test(key))
      .forEach((key) => localStorage.removeItem(key));
    sessionStorage.clear();
  } catch {
    // Storage is blocked, so there was nothing saved.
  }
};

/** Local calendar day, e.g. 2026-12-29. */
export const dayKey = (date = new Date()): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const recordActivity = (): void => {
  const days = readJson<string[]>('mm_activity', []);
  const today = dayKey();
  if (!days.includes(today)) writeJson('mm_activity', [...days, today]);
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
