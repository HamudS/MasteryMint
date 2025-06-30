import { supabase } from '../lib/supabase'
import { FlashcardDeck, Flashcard } from '../types/database'
import { getCachedOrFetch, cacheData, invalidateCache } from '../utils/cacheUtils'

export const flashcardsService = {
  // Get all flashcard decks for the current user
  async getDecks(): Promise<FlashcardDeck[]> {
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData?.user?.id;
      
      // If user is not authenticated, return empty array
      if (!userId) {
        return [];
      }
      
      // Use cache with userId as part of the key
      const cacheKey = `flashcard_decks_${userId}`;
      
      return await getCachedOrFetch(
        cacheKey,
        async () => {
          const { data, error } = await supabase
            .from('flashcard_decks')
            .select('*')
            .eq('user_id', userId)
            .order('updated_at', { ascending: false });

          if (error) {
            console.error('Error fetching flashcard decks:', error);
            throw error;
          }

          return data || [];
        },
        10 * 60 * 1000 // 10 minutes cache TTL
      );
    } catch (error) {
      console.error('Error in getDecks:', error);
      return [];
    }
  },

  // Get flashcards for a specific deck
  async getFlashcards(deckId: string): Promise<Flashcard[]> {
    // Use cache with deck id as key
    const cacheKey = `flashcards_${deckId}`;
    
    return await getCachedOrFetch(
      cacheKey,
      async () => {
        const { data, error } = await supabase
          .from('flashcards')
          .select('*')
          .eq('deck_id', deckId)
          .order('created_at', { ascending: true });

        if (error) {
          console.error('Error fetching flashcards:', error);
          throw error;
        }

        return data || [];
      },
      5 * 60 * 1000 // 5 minutes cache TTL
    );
  },

  // Create a new flashcard deck
  async createDeck(deck: Omit<FlashcardDeck, 'id' | 'user_id' | 'created_at' | 'updated_at'>, userId: string): Promise<FlashcardDeck> {
    const { data, error } = await supabase
      .from('flashcard_decks')
      .insert([{ ...deck, user_id: userId }])
      .select()
      .single();

    if (error) {
      console.error('Error creating flashcard deck:', error);
      throw error;
    }

    // Invalidate the decks list cache
    invalidateCache(`flashcard_decks_${userId}`);
    
    // Cache the new deck
    if (data) {
      cacheData(`flashcard_deck_${data.id}`, data);
    }

    return data;
  },

  // Create flashcards for a deck
  async createFlashcards(deckId: string, flashcards: Array<{ front: string; back: string }>): Promise<Flashcard[]> {
    const flashcardsToInsert = flashcards.map(card => ({
      deck_id: deckId,
      front: card.front,
      back: card.back
    }));

    const { data, error } = await supabase
      .from('flashcards')
      .insert(flashcardsToInsert)
      .select();

    if (error) {
      console.error('Error creating flashcards:', error);
      throw error;
    }

    // Invalidate the flashcards cache for this deck
    invalidateCache(`flashcards_${deckId}`);

    return data || [];
  },

  // Update flashcard review data
  async updateFlashcardReview(id: string, difficulty: number): Promise<void> {
    const now = new Date();
    const nextReview = new Date();
    
    // Simple spaced repetition algorithm
    const intervals = [1, 3, 7, 14, 30]; // days
    const intervalIndex = Math.min(difficulty, intervals.length - 1);
    nextReview.setDate(now.getDate() + intervals[intervalIndex]);

    const { data, error } = await supabase
      .from('flashcards')
      .update({
        difficulty,
        last_reviewed: now.toISOString(),
        next_review: nextReview.toISOString()
      })
      .eq('id', id)
      .select('deck_id');

    if (error) {
      console.error('Error updating flashcard review:', error);
      throw error;
    }

    // Invalidate the flashcards cache for this deck
    if (data && data.length > 0) {
      invalidateCache(`flashcards_${data[0].deck_id}`);
      invalidateCache(`due_flashcards_${data[0].deck_id}`);
    }
    
    // Also invalidate the general due flashcards cache
    invalidateCache('due_flashcards');
  },

  // Get due flashcards
  async getDueFlashcards(deckId?: string): Promise<Flashcard[]> {
    try {
      // Use different cache keys based on whether a deck ID is provided
      const cacheKey = deckId ? `due_flashcards_${deckId}` : 'due_flashcards';
      
      return await getCachedOrFetch(
        cacheKey,
        async () => {
          let query = supabase
            .from('flashcards')
            .select('*')
            .or('next_review.is.null,next_review.lte.' + new Date().toISOString());

          if (deckId) {
            query = query.eq('deck_id', deckId);
          }

          const { data, error } = await query;

          if (error) {
            console.error('Error fetching due flashcards:', error);
            throw error;
          }

          return data || [];
        },
        2 * 60 * 1000 // 2 minutes cache TTL (shorter for due items that change frequently)
      );
    } catch (error) {
      console.error('Error in getDueFlashcards:', error);
      return [];
    }
  }
};