import { db, recordActivity } from '../lib/localDb';
import { AudioLesson } from '../types/database';

const TABLE = 'audio_lessons';

export const audioLessonsService = {
  async getAudioLessons(): Promise<AudioLesson[]> {
    return db.all<AudioLesson>(TABLE).reverse();
  },

  async createAudioLesson(lesson: Pick<AudioLesson, 'title' | 'content' | 'duration'>): Promise<AudioLesson> {
    return db.insert<AudioLesson>(TABLE, { progress: 0, ...lesson });
  },

  async updateProgress(id: string, progress: number): Promise<void> {
    db.update<AudioLesson>(TABLE, id, { progress, last_played: new Date().toISOString() });
    recordActivity();
  },
};
