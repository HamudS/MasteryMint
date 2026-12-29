import { db } from '../lib/localDb';
import { StudyPageContent } from '../types/database';
import { StudyMaterial } from './material/generate';

const TABLE = 'study_page_content';

export const studyPageContentService = {
  async getStudyPageContent(moduleId: string): Promise<StudyPageContent | null> {
    return db.all<StudyPageContent>(TABLE).find((row) => row.module_id === moduleId) ?? null;
  },

  async saveStudyPageContent(moduleId: string, content: StudyMaterial): Promise<StudyPageContent> {
    db.remove<StudyPageContent>(TABLE, (row) => row.module_id === moduleId);
    return db.insert<StudyPageContent>(TABLE, { module_id: moduleId, ...content });
  },
};
