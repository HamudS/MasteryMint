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

/** Makes a study module from a file, pasted notes, or a topic to look up. */
export const createModule = async (input: string, file?: File | null): Promise<StudyModule> => {
  const source = file ? await fileSource(file) : looksLikeNotes(input) ? notesSource(input) : await topicSource(input);
  return saveModule(buildMaterial(source), `Made from ${source.label}`);
};

/** Makes a stand-alone quiz about a topic. */
export const createQuestions = async (topic: string, count: number, difficulty: Difficulty): Promise<QuizQuestion[]> => {
  const questions = buildQuiz(await topicSource(topic), count, difficulty);
  if (questions.length < 3) throw new MaterialError(`There isn’t enough about “${topic}” to make a quiz. Try a broader topic.`);
  return questions;
};

/** Makes an audio lesson about a topic. */
export const createLesson = async (topic: string): Promise<{ title: string; content: string; duration: number }> => {
  const material = buildMaterial(await topicSource(topic));
  return { title: material.title, content: material.audio.transcript, duration: material.audio.duration };
};
