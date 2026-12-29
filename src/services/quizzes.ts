import { db, readJson, recordActivity, writeJson } from '../lib/localDb';
import { Quiz, QuizQuestion } from '../types/database';
import { mistakesService } from './daily';
import { studyModulesService } from './studyModules';
import { studyPageContentService } from './studyPageContent';
import { userProgressService } from './userProgress';

const RESULTS = 'mm_quiz_results';
type Result = Pick<Quiz, 'score' | 'total_questions' | 'completed_at' | 'time_spent' | 'answers'>;

export const quizzesService = {
  /** Quizzes made on the quiz page plus the quiz inside every study module. */
  async getQuizzes(): Promise<Quiz[]> {
    const results = readJson<Record<string, Result>>(RESULTS, {});
    const own = db.all<Quiz>('quizzes').reverse();
    const fromModules: Quiz[] = [];
    for (const module of await studyModulesService.getStudyModules()) {
      const content = await studyPageContentService.getStudyPageContent(module.id);
      if (!content?.quiz.questions.length) continue;
      fromModules.push({
        id: module.id,
        title: module.title,
        questions: content.quiz.questions,
        fromModule: true,
        created_at: module.created_at,
        updated_at: module.updated_at,
      });
    }
    return [...own, ...fromModules].map((quiz) => ({ ...quiz, ...results[quiz.id] }));
  },

  async remove(id: string): Promise<void> {
    db.remove<Quiz>('quizzes', (quiz) => quiz.id === id);
    db.remove<{ id: string; key: string; created_at: string; updated_at: string }>('mistakes', (mistake) => mistake.key.startsWith(`${id}:`));
  },

  async createQuiz(title: string, questions: QuizQuestion[]): Promise<Quiz> {
    return db.insert<Quiz>('quizzes', { title, questions });
  },

  /** Saves the result and moves the topic's mastery to the score. */
  async saveResult(quiz: { id: string; title: string }, answers: number[], questions: QuizQuestion[], seconds: number): Promise<void> {
    const score = questions.filter((question, index) => answers[index] === question.correctAnswer).length;
    writeJson(RESULTS, {
      ...readJson<Record<string, Result>>(RESULTS, {}),
      [quiz.id]: {
        score,
        total_questions: questions.length,
        completed_at: new Date().toISOString(),
        time_spent: seconds,
        answers,
      },
    });
    questions.forEach((question, index) => {
      if (answers[index] !== question.correctAnswer) mistakesService.add(`${quiz.id}:${question.id}`, quiz.title, question);
    });
    await userProgressService.updateTopicProgress(quiz.title, Math.round((score / questions.length) * 100));
    recordActivity();
  },
};
