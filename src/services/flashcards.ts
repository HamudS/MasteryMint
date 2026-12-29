import { db, readJson, recordActivity, writeJson } from '../lib/localDb';
import { Flashcard, FlashcardDeck } from '../types/database';
import { studyModulesService } from './studyModules';
import { studyPageContentService } from './studyPageContent';

export type Rating = 0 | 2 | 4; // didn't know, almost, knew it

/** A card counts as mastered once it is not due for three weeks. */
export const MASTERED_DAYS = 21;

type Review = Pick<Flashcard, 'difficulty' | 'interval' | 'last_reviewed' | 'next_review'>;
const reviewKey = (moduleId: string) => `flashcard_review_${moduleId}`;

const currentInterval = (card: Partial<Flashcard>): number =>
  card.interval ?? (card.last_reviewed ? ((card.difficulty ?? 0) >= 4 ? 7 : 1) : 0);

/** Days until a card comes back after this answer. Each "knew it" spaces it out further. */
export const nextInterval = (card: Partial<Flashcard>, rating: Rating): number => {
  const previous = currentInterval(card);
  if (rating === 0) return 1;
  if (rating === 2) return previous ? Math.max(2, Math.round(previous * 1.2)) : 2;
  return previous ? Math.max(previous + 1, Math.round(previous * 2.5)) : 4;
};

const reviewFor = (card: Partial<Flashcard>, rating: Rating): Review => {
  const interval = nextInterval(card, rating);
  const next = new Date();
  next.setHours(4, 0, 0, 0); // early morning, so a card due "tomorrow" is due all of tomorrow
  next.setDate(next.getDate() + interval);
  return { difficulty: rating, interval, last_reviewed: new Date().toISOString(), next_review: next.toISOString() };
};

export const isDue = (card: Flashcard, now = new Date()): boolean => !card.next_review || new Date(card.next_review) <= now;
export const isMastered = (card: Flashcard): boolean => currentInterval(card) >= MASTERED_DAYS;

export const deckStats = (cards: Flashcard[]) => {
  const reviewed = cards.map((card) => card.last_reviewed).filter(Boolean).sort() as string[];
  const mastered = cards.filter(isMastered).length;
  return {
    total: cards.length,
    due: cards.filter((card) => isDue(card)).length,
    fresh: cards.filter((card) => !card.last_reviewed).length,
    mastered,
    mastery: cards.length ? Math.round((mastered / cards.length) * 100) : 0,
    lastReviewed: reviewed[reviewed.length - 1] ?? null,
  };
};

export interface DeckSummary extends ReturnType<typeof deckStats> {
  id: string;
  name: string;
  fromModule: boolean;
}

export const flashcardsService = {
  async getDecks(): Promise<FlashcardDeck[]> {
    return db.all<FlashcardDeck>('flashcard_decks').reverse();
  },

  /** Cards of a custom deck, or of a study module, with their review dates. */
  async getCards(deckId: string): Promise<Flashcard[]> {
    const own = db.all<Flashcard>('flashcards').filter((card) => card.deck_id === deckId);
    if (own.length > 0 || db.get('flashcard_decks', deckId)) return own;
    const content = await studyPageContentService.getStudyPageContent(deckId);
    const reviews = readJson<Record<string, Review>>(reviewKey(deckId), {});
    return (content?.flashcards ?? []).map((card, index) => ({
      id: `${deckId}-card-${index}`,
      deck_id: deckId,
      front: card.front,
      back: card.back,
      created_at: content!.created_at,
      updated_at: content!.updated_at,
      ...(reviews[index] ?? { difficulty: 0 }),
    }));
  },

  /** Custom decks and module decks that have cards, with their review state. */
  async summaries(): Promise<DeckSummary[]> {
    const custom = (await flashcardsService.getDecks()).map((deck) => ({ id: deck.id, name: deck.name, fromModule: false }));
    const modules = (await studyModulesService.getStudyModules()).map((module) => ({ id: module.id, name: module.title, fromModule: true }));
    const summaries: DeckSummary[] = [];
    for (const deck of [...custom, ...modules]) {
      const stats = deckStats(await flashcardsService.getCards(deck.id));
      if (stats.total > 0) summaries.push({ ...deck, ...stats });
    }
    return summaries;
  },

  async createDeck(deck: { name: string; description?: string }, cards: Array<{ front: string; back: string }>): Promise<FlashcardDeck> {
    const created = db.insert<FlashcardDeck>('flashcard_decks', deck);
    cards.forEach((card) => db.insert<Flashcard>('flashcards', { deck_id: created.id, difficulty: 0, ...card }));
    return created;
  },

  async removeDeck(id: string): Promise<void> {
    db.remove<Flashcard>('flashcards', (card) => card.deck_id === id);
    db.remove<FlashcardDeck>('flashcard_decks', (deck) => deck.id === id);
  },

  async reviewCard(id: string, rating: Rating): Promise<number> {
    let review: Review;
    if (id.includes('-card-')) {
      const [moduleId, index] = id.split('-card-');
      const reviews = readJson<Record<string, Review>>(reviewKey(moduleId), {});
      review = reviewFor(reviews[index] ?? {}, rating);
      writeJson(reviewKey(moduleId), { ...reviews, [index]: review });
    } else {
      review = reviewFor(db.get<Flashcard>('flashcards', id) ?? {}, rating);
      db.update<Flashcard>('flashcards', id, review);
    }
    recordActivity();
    return review.interval ?? 1;
  },
};

/** "tomorrow", "in 4 days", "in 3 weeks". */
export const whenLabel = (days: number): string => {
  if (days <= 1) return 'tomorrow';
  if (days < 14) return `in ${days} days`;
  if (days < 60) return `in ${Math.round(days / 7)} weeks`;
  return `in ${Math.round(days / 30)} months`;
};
