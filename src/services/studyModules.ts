import { db, forget, recordActivity } from '../lib/localDb';
import { StudyModule, StudyPageContent } from '../types/database';
import { readJson, writeJson } from '../lib/localDb';

const TABLE = 'study_modules';
type NewModule = Pick<StudyModule, 'title' | 'description' | 'progress' | 'status'>;

export const studyModulesService = {
  async getStudyModules(): Promise<StudyModule[]> {
    return db.all<StudyModule>(TABLE).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  },

  async getStudyModule(id: string): Promise<StudyModule | null> {
    return db.get<StudyModule>(TABLE, id);
  },

  async createStudyModule(module: NewModule): Promise<StudyModule> {
    return db.insert<StudyModule>(TABLE, { ...module });
  },

  /** Progress only moves forward, so reopening an earlier step never lowers it. */
  async updateProgress(id: string, progress: number): Promise<void> {
    const module = db.get<StudyModule>(TABLE, id);
    if (!module || module.progress >= progress) return;
    const status = progress === 100 ? 'completed' : progress > 0 ? 'in-progress' : 'not-started';
    db.update<StudyModule>(TABLE, id, { progress, status });
    recordActivity();
  },

  /** Deletes a module with its cards, quiz results and missed questions. */
  async remove(id: string): Promise<void> {
    db.remove<StudyModule>(TABLE, (module) => module.id === id);
    db.remove<StudyPageContent>('study_page_content', (content) => content.module_id === id);
    db.remove<{ id: string; key: string; created_at: string; updated_at: string }>('mistakes', (mistake) => mistake.key.startsWith(`${id}:`));
    const results = readJson<Record<string, unknown>>('mm_quiz_results', {});
    delete results[id];
    writeJson('mm_quiz_results', results);
    forget(`flashcard_review_${id}`);
  },
};
