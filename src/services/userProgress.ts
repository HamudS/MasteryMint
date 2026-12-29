import { db, dayKey, recordActivity, Row } from '../lib/localDb';
import { UserProgress } from '../types/database';

const TABLE = 'user_progress';
const HISTORY = 'progress_history';

export interface ProgressEvent extends Row {
  topic: string;
  mastery_level: number;
}

export interface OverallStats {
  totalTopics: number;
  averageMastery: number;
  topicsDue: number;
  totalStudyTime: number;
}

const average = (values: number[]) =>
  values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0;

/** Average mastery for each of the last `days` days, starting at the first result. */
export const masteryByDay = (events: ProgressEvent[], days: number, now = new Date()) => {
  const sorted = [...events].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const points: Array<{ Date: string; Mastery: number }> = [];
  for (let back = days - 1; back >= 0; back--) {
    const date = new Date(now);
    date.setDate(date.getDate() - back);
    const latest = new Map<string, number>();
    sorted
      .filter((event) => dayKey(new Date(event.created_at)) <= dayKey(date))
      .forEach((event) => latest.set(event.topic, event.mastery_level));
    if (latest.size === 0) continue;
    points.push({
      Date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      Mastery: average([...latest.values()]),
    });
  }
  return points;
};

export const userProgressService = {
  async getUserProgress(): Promise<UserProgress[]> {
    return db.all<UserProgress>(TABLE).sort((a, b) => b.mastery_level - a.mastery_level);
  },

  async getHistory(): Promise<ProgressEvent[]> {
    return db.all<ProgressEvent>(HISTORY);
  },

  async updateTopicProgress(topic: string, masteryLevel: number): Promise<UserProgress> {
    const next = new Date();
    next.setDate(next.getDate() + Math.max(1, Math.floor(masteryLevel / 20))); // 1 to 5 days
    const patch = {
      mastery_level: masteryLevel,
      last_reviewed: new Date().toISOString(),
      next_review: next.toISOString(),
    };
    const existing = db.all<UserProgress>(TABLE).find((row) => row.topic === topic);
    db.insert<ProgressEvent>(HISTORY, { topic, mastery_level: masteryLevel });
    recordActivity();
    return existing
      ? db.update<UserProgress>(TABLE, existing.id, patch)
      : db.insert<UserProgress>(TABLE, { topic, study_time: 0, ...patch });
  },

  async getOverallStats(): Promise<OverallStats> {
    const rows = db.all<UserProgress>(TABLE);
    const now = new Date();
    const minutes = db.all<Row & { minutes: number }>('study_time').reduce((sum, row) => sum + row.minutes, 0);
    return {
      totalTopics: rows.length,
      averageMastery: average(rows.map((row) => row.mastery_level)),
      topicsDue: rows.filter((row) => new Date(row.next_review) <= now).length,
      totalStudyTime: minutes,
    };
  },

  async addStudyTime(topic: string, minutes: number): Promise<void> {
    db.insert<Row & { topic: string; minutes: number }>('study_time', { topic, minutes });
    recordActivity();
  },
};
