import { QuizQuestion, StudyModule } from '../../types/database';
import { studyModulesService } from '../studyModules';
import { studyPageContentService } from '../studyPageContent';
import { buildMaterial, buildQuiz, Difficulty, MaterialError, StudyMaterial } from './generate';
import { fileSource, looksLikeNotes, notesSource, topicSource } from './source';

export { MaterialError } from './generate';

export const saveModule = async (material: StudyMaterial, description: string): Promise<StudyModule> => {
  const module = await studyModulesService.createStudyModule({
    title: material.title,
    description,
    progress: 0,
    status: 'not-started',
  });
  await studyPageContentService.saveStudyPageContent(module.id, material);
  return module;
};

export type Stage = 'find' | 'read' | 'build';

/** Makes a study module from a file, pasted notes, or a topic to look up. */
export const createModule = async (input: string, file?: File | null, onStage?: (stage: Stage) => void): Promise<StudyModule> => {
  let source;
  if (file) {
    onStage?.('read');
    source = await fileSource(file);
  } else if (looksLikeNotes(input)) {
    onStage?.('read');
    source = notesSource(input);
  } else {
    onStage?.('find');
    source = await topicSource(input);
  }
  onStage?.('build');
  return saveModule(buildMaterial(source), `Made from ${source.label}`);
};

/** Makes a stand-alone quiz about a topic. */
export const createQuestions = async (topic: string, count: number, difficulty: Difficulty): Promise<QuizQuestion[]> => {
  const questions = buildQuiz(await topicSource(topic), count, difficulty);
  if (questions.length < 3) throw new MaterialError(`There isn’t enough about “${topic}” to make a quiz. Try a broader topic.`);
  return questions;
};
