import { db, recordActivity } from '../lib/localDb';
import { StudyModule } from '../types/database';

const TABLE = 'study_modules';
type NewModule = Pick<StudyModule, 'title' | 'description' | 'progress' | 'status'>;

export const studyModulesService = {
  async getStudyModules(): Promise<StudyModule[]> {
    return db.all<StudyModule>(TABLE).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  },

  async createStudyModule(module: NewModule): Promise<StudyModule> {
    return db.insert<StudyModule>(TABLE, { ...module });
  },

  async updateProgress(id: string, progress: number): Promise<void> {
    const status = progress === 100 ? 'completed' : progress > 0 ? 'in-progress' : 'not-started';
    db.update<StudyModule>(TABLE, id, { progress, status });
    recordActivity();
  },
};
