import { beforeEach, describe, expect, it } from 'vitest';
import { studyStreak } from '../src/lib/localDb';
import { chooseItems, dailyService, mistakesService, mixTopics, SessionItem } from '../src/services/daily';
import { deckStats, flashcardsService } from '../src/services/flashcards';
import { masteryByDay, userProgressService } from '../src/services/userProgress';
import { quizzesService } from '../src/services/quizzes';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  Object.assign(globalThis, {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
    },
  });
});

describe('studyStreak', () => {
  const now = new Date(2026, 11, 29, 12);
  it('counts back from today', () => expect(studyStreak(['2026-12-27', '2026-12-28', '2026-12-29'], now)).toBe(3));
  it('still counts when today is not done yet', () => expect(studyStreak(['2026-12-27', '2026-12-28'], now)).toBe(2));
  it('ends after a missed day', () => expect(studyStreak(['2026-12-26'], now)).toBe(0));
});

describe('flashcards', () => {
  it('schedules a card after a review', async () => {
    const deck = await flashcardsService.createDeck({ name: 'Test' }, [{ front: 'a', back: 'b' }, { front: 'c', back: 'd' }]);
    const [card] = await flashcardsService.getCards(deck.id);
    await flashcardsService.reviewCard(card.id, 4);
    expect(deckStats(await flashcardsService.getCards(deck.id))).toMatchObject({ total: 2, due: 1, mastery: 50 });
  });
});

describe('quiz results', () => {
  it('scores answers and updates mastery', async () => {
    const questions = [0, 1].map((n) => ({ id: `q${n}`, question: '?', options: ['a', 'b', 'c', 'd'], correctAnswer: n }));
    const quiz = await quizzesService.createQuiz('Topic', questions);
    await quizzesService.saveResult(quiz, [0, 3], questions, 20);
    expect((await quizzesService.getQuizzes())[0]).toMatchObject({ score: 1, total_questions: 2, answers: [0, 3] });
    expect((await userProgressService.getOverallStats()).averageMastery).toBe(50);
  });
});

describe('masteryByDay', () => {
  it('carries the latest result forward', () => {
    const event = (day: number, mastery_level: number) => {
      const at = new Date(2026, 11, day, 12).toISOString();
      return { id: `${day}`, topic: 'A', mastery_level, created_at: at, updated_at: at };
    };
    const points = masteryByDay([event(26, 40), event(28, 80)], 7, new Date(2026, 11, 29, 12));
    expect(points.map((point) => point.Mastery)).toEqual([40, 40, 80, 80]);
  });
});

const question = { id: 'q1', question: '?', options: ['a', 'b', 'c', 'd'], correctAnswer: 0 };
const item = (topic: string, n: number): SessionItem => ({ kind: 'question', key: `${topic}${n}`, topic, question, wasMissed: false });

describe('learning from mistakes', () => {
  it('saves only the questions that were missed', async () => {
    const quiz = await quizzesService.createQuiz('Topic', [question, { ...question, id: 'q2' }]);
    await quizzesService.saveResult(quiz, [0, 2], quiz.questions, 5);
    expect(mistakesService.due().map((mistake) => mistake.question.id)).toEqual(['q2']);
  });

  it('spaces a missed question out, then retires it', () => {
    mistakesService.add('k', 'Topic', question);
    const gaps = [1, 3, 7].map((days) => {
      mistakesService.answer('k', true);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return Math.round((new Date(mistakesService.all()[0].due).getTime() - today.getTime()) / 86400000) === days;
    });
    expect(gaps).toEqual([true, true, true]);
    mistakesService.answer('k', true);
    expect(mistakesService.all()).toEqual([]);
  });

  it('starts over when it is missed again', () => {
    mistakesService.add('k', 'Topic', question);
    mistakesService.answer('k', true);
    mistakesService.answer('k', false);
    expect(mistakesService.all()[0].correct).toBe(0);
    expect(mistakesService.due()).toEqual([]);
  });
});

describe('daily session', () => {
  it('mixes topics', () => {
    const mixed = mixTopics([item('A', 1), item('A', 2), item('B', 1), item('B', 2)]).map((entry) => entry.topic);
    expect(mixed).toEqual(['A', 'B', 'A', 'B']);
  });

  it('never goes over its size or repeats an item', () => {
    const many = (topic: string) => Array.from({ length: 20 }, (_, n) => item(topic, n));
    const chosen = chooseItems(many('missed'), many('cards'), many('fresh'));
    expect(chosen.length).toBe(10);
    expect(new Set(chosen.map((entry) => entry.key)).size).toBe(10);
    expect(chosen.filter((entry) => entry.topic === 'missed').length).toBe(5);
  });

  it('is empty when there is nothing to study', async () => {
    expect(await dailyService.buildSession()).toEqual([]);
  });
});
