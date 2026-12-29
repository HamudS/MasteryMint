import { db, dayKey, readJson, recordActivity, Row, writeJson } from '../lib/localDb';
import { Flashcard, QuizQuestion } from '../types/database';
import { flashcardsService, isDue, Rating } from './flashcards';
import { studyModulesService } from './studyModules';
import { studyPageContentService } from './studyPageContent';

const MISTAKES = 'mistakes';
const DONE = 'mm_daily_done';
export const SESSION_SIZE = 10;

// Days until a missed question comes back, by how many times it has been answered correctly since.
// After the last one it counts as learned.
const RETURN_AFTER = [1, 3, 7];

export interface Mistake extends Row {
  /** Quiz or module id plus question id. */
  key: string;
  topic: string;
  question: QuizQuestion;
  correct: number;
  due: string;
}

export type SessionItem =
  | { kind: 'question'; key: string; topic: string; question: QuizQuestion; wasMissed: boolean }
  | { kind: 'card'; key: string; topic: string; card: Flashcard };

const inDays = (days: number) => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date.toISOString();
};

export const mistakesService = {
  all: (): Mistake[] => db.all<Mistake>(MISTAKES),

  due: (now = new Date()): Mistake[] => mistakesService.all().filter((mistake) => new Date(mistake.due) <= now),

  /** Saves a missed question so it comes back in the next daily session. */
  add(key: string, topic: string, question: QuizQuestion, due = new Date().toISOString()): void {
    db.remove<Mistake>(MISTAKES, (mistake) => mistake.key === key);
    db.insert<Mistake>(MISTAKES, { key, topic, question, correct: 0, due });
  },

  /** Moves a missed question further away, or back to tomorrow when it is missed again. */
  answer(key: string, right: boolean): void {
    const mistake = mistakesService.all().find((item) => item.key === key);
    if (!mistake) return;
    if (!right) {
      db.update<Mistake>(MISTAKES, mistake.id, { correct: 0, due: inDays(1) });
    } else if (mistake.correct >= RETURN_AFTER.length) {
      db.remove<Mistake>(MISTAKES, (item) => item.key === key);
    } else {
      db.update<Mistake>(MISTAKES, mistake.id, { correct: mistake.correct + 1, due: inDays(RETURN_AFTER[mistake.correct]) });
    }
  },
};

/** Orders items so the same topic rarely comes twice in a row. */
export const mixTopics = (items: SessionItem[]): SessionItem[] => {
  const byTopic = new Map<string, SessionItem[]>();
  items.forEach((item) => byTopic.set(item.topic, [...(byTopic.get(item.topic) ?? []), item]));
  const mixed: SessionItem[] = [];
  let previous = '';
  while (mixed.length < items.length) {
    const [topic, queue] = [...byTopic]
      .filter(([, left]) => left.length > 0)
      .sort((a, b) => Number(a[0] === previous) - Number(b[0] === previous) || b[1].length - a[1].length)[0];
    mixed.push(queue.shift()!);
    previous = topic;
  }
  return mixed;
};

/** Missed questions first, then cards that are due, then new questions to fill the session. */
export const chooseItems = (missed: SessionItem[], cards: SessionItem[], fresh: SessionItem[], size = SESSION_SIZE): SessionItem[] => {
  const chosen = missed.slice(0, Math.ceil(size / 2));
  chosen.push(...cards.slice(0, Math.min(Math.ceil(size * 0.6), size - chosen.length)));
  chosen.push(...fresh.slice(0, size - chosen.length));
  chosen.push(...cards.filter((card) => !chosen.includes(card)).slice(0, size - chosen.length));
  return mixTopics(chosen);
};

const shuffled = <T>(items: T[]): T[] =>
  items
    .map((item) => ({ item, rank: Math.random() }))
    .sort((a, b) => a.rank - b.rank)
    .map(({ item }) => item);

export const dailyService = {
  async buildSession(): Promise<SessionItem[]> {
    const due = mistakesService.due();
    const known = new Set(mistakesService.all().map((mistake) => mistake.key));
    const missed: SessionItem[] = due.map(({ key, topic, question }) => ({ kind: 'question', key, topic, question, wasMissed: true }));
    const cards: SessionItem[] = [];
    const fresh: SessionItem[] = [];
    for (const deck of await flashcardsService.getDecks()) {
      for (const card of await flashcardsService.getCards(deck.id)) cards.push({ kind: 'card', key: card.id, topic: deck.name, card });
    }
    for (const module of await studyModulesService.getStudyModules()) {
      for (const card of await flashcardsService.getCards(module.id)) cards.push({ kind: 'card', key: card.id, topic: module.title, card });
      const content = await studyPageContentService.getStudyPageContent(module.id);
      for (const question of content?.quiz.questions ?? []) {
        const key = `${module.id}:${question.id}`;
        if (!known.has(key)) fresh.push({ kind: 'question', key, topic: module.title, question, wasMissed: false });
      }
    }
    // Cards already in review come before cards never seen
    const dueCards = shuffled(cards.filter((item) => item.kind === 'card' && isDue(item.card))).sort(
      (a, b) => Number(a.kind === 'card' && !a.card.last_reviewed) - Number(b.kind === 'card' && !b.card.last_reviewed)
    );
    return chooseItems(missed, dueCards, shuffled(fresh));
  },

  /** Records the first answer to an item. */
  async record(item: SessionItem, right: boolean, rating: Rating = right ? 4 : 0): Promise<void> {
    if (item.kind === 'card') {
      await flashcardsService.reviewCard(item.card.id, rating);
      return;
    }
    if (item.wasMissed) mistakesService.answer(item.key, right);
    else if (!right) mistakesService.add(item.key, item.topic, item.question, inDays(1));
    recordActivity();
  },

  finish: (): void => writeJson(DONE, dayKey()),
  doneToday: (): boolean => readJson<string>(DONE, '') === dayKey(),
};
