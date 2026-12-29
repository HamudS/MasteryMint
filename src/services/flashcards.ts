import { db, readJson, recordActivity, writeJson } from '../lib/localDb';
import { Flashcard, FlashcardDeck } from '../types/database';
import { studyPageContentService } from './studyPageContent';

// Days until a card comes back, by how well it was remembered.
const INTERVALS = [1, 3, 7, 14, 30];
export const MASTERED = 4;

type Review = Pick<Flashcard, 'difficulty' | 'last_reviewed' | 'next_review'>;
const reviewKey = (moduleId: string) => `flashcard_review_${moduleId}`;

const reviewFor = (difficulty: number): Review => {
  const next = new Date();
  next.setDate(next.getDate() + INTERVALS[Math.min(difficulty, INTERVALS.length - 1)]);
  return { difficulty, last_reviewed: new Date().toISOString(), next_review: next.toISOString() };
};

export const isDue = (card: Flashcard, now = new Date()): boolean =>
  !card.next_review || new Date(card.next_review) <= now;

export const deckStats = (cards: Flashcard[]) => {
  const reviewed = cards.map((card) => card.last_reviewed).filter(Boolean).sort() as string[];
  const mastered = cards.filter((card) => card.last_reviewed && card.difficulty >= MASTERED).length;
  return {
    total: cards.length,
    due: cards.filter((card) => isDue(card)).length,
    mastery: cards.length ? Math.round((mastered / cards.length) * 100) : 0,
    lastReviewed: reviewed[reviewed.length - 1] ?? null,
  };
};

export const flashcardsService = {
  async getDecks(): Promise<FlashcardDeck[]> {
    return db.all<FlashcardDeck>('flashcard_decks').reverse();
  },

  /** Cards of a custom deck, or of a study module, with their review dates. */
  async getCards(deckId: string): Promise<Flashcard[]> {
    const own = db.all<Flashcard>('flashcards').filter((card) => card.deck_id === deckId);
    if (own.length > 0) return own;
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

  async createDeck(
    deck: { name: string; description?: string },
    cards: Array<{ front: string; back: string }>
  ): Promise<FlashcardDeck> {
    const created = db.insert<FlashcardDeck>('flashcard_decks', deck);
    cards.forEach((card) =>
      db.insert<Flashcard>('flashcards', { deck_id: created.id, difficulty: 0, ...card })
    );
    return created;
  },

  async reviewCard(id: string, difficulty: number): Promise<void> {
    const review = reviewFor(difficulty);
    if (id.includes('-card-')) {
      const [moduleId, index] = id.split('-card-');
      const reviews = readJson<Record<string, Review>>(reviewKey(moduleId), {});
      writeJson(reviewKey(moduleId), { ...reviews, [index]: review });
    } else {
      db.update<Flashcard>('flashcards', id, review);
    }
    recordActivity();
  },
};
