import { useState, useEffect } from 'react'
import { flashcardsService } from '../services/flashcards'
import { FlashcardDeck, Flashcard } from '../types/database'
import { useAuthContext } from '../contexts/AuthContext'
import { studyPageContentService } from '../services/studyPageContent'

export const useFlashcards = () => {
  const [decks, setDecks] = useState<FlashcardDeck[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { user } = useAuthContext()

  const fetchDecks = async () => {
    try {
      setLoading(true)
      const deckData = await flashcardsService.getDecks()
      setDecks(deckData)
      setError(null)
    } catch (err) {
      console.error('Error fetching flashcard decks:', err)
      setError('Failed to load flashcard decks')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDecks()
  }, [])

  const createDeck = async (deckData: Omit<FlashcardDeck, 'id' | 'user_id' | 'created_at' | 'updated_at'>, flashcards: Array<{ front: string; back: string }>) => {
    try {
      if (!user?.id) {
        throw new Error('User must be authenticated to create a deck')
      }
      
      const newDeck = await flashcardsService.createDeck(deckData, user.id)
      if (flashcards.length > 0) {
        await flashcardsService.createFlashcards(newDeck.id, flashcards)
      }
      setDecks(prev => [newDeck, ...prev])
      return newDeck
    } catch (err) {
      console.error('Error creating flashcard deck:', err)
      throw err
    }
  }

  const getDueFlashcards = async (deckId?: string) => {
    try {
      // If deckId starts with a UUID pattern, it's a regular flashcard deck
      if (deckId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(deckId)) {
        return await flashcardsService.getDueFlashcards(deckId)
      } 
      
      // Otherwise, it might be a study module ID
      if (deckId) {
        try {
          const pageContent = await studyPageContentService.getStudyPageContent(deckId)
          if (pageContent && pageContent.flashcards && pageContent.flashcards.length > 0) {
            // Convert study module flashcards to the Flashcard type
            return pageContent.flashcards.map((card, index) => ({
              id: `${deckId}-card-${index}`,
              deck_id: deckId,
              front: card.front,
              back: card.back,
              difficulty: 0,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            })) as Flashcard[]
          }
        } catch (err) {
          console.error('Error fetching study module flashcards:', err)
        }
      }
      
      // Default to regular flashcards if no study module flashcards found
      return await flashcardsService.getDueFlashcards(deckId)
    } catch (err) {
      console.error('Error fetching due flashcards:', err)
      throw err
    }
  }

  const updateFlashcardReview = async (id: string, difficulty: number) => {
    try {
      // If id contains a hyphen, it's a study module flashcard
      if (id.includes('-card-')) {
        // For study module flashcards, store review data in localStorage
        const [moduleId, cardIndex] = id.split('-card-');
        const localStorageKey = `flashcard_review_${moduleId}`;
        
        // Get existing review data or initialize new object
        const existingData = localStorage.getItem(localStorageKey);
        const reviewData = existingData ? JSON.parse(existingData) : {};
        
        // Update the review data for this card
        reviewData[cardIndex] = {
          difficulty,
          lastReviewed: new Date().toISOString(),
          nextReview: calculateNextReviewDate(difficulty)
        };
        
        // Save back to localStorage
        localStorage.setItem(localStorageKey, JSON.stringify(reviewData));
        return;
      }
      
      // Otherwise, update the regular flashcard
      await flashcardsService.updateFlashcardReview(id, difficulty)
    } catch (err) {
      console.error('Error updating flashcard review:', err)
      throw err
    }
  }
  
  // Helper function to calculate next review date based on difficulty
  const calculateNextReviewDate = (difficulty: number): string => {
    const now = new Date();
    const intervals = [1, 3, 7, 14, 30]; // days
    const intervalIndex = Math.min(difficulty, intervals.length - 1);
    const nextReview = new Date(now);
    nextReview.setDate(now.getDate() + intervals[intervalIndex]);
    return nextReview.toISOString();
  };

  return {
    decks,
    loading,
    error,
    refetch: fetchDecks,
    createDeck,
    getDueFlashcards,
    updateFlashcardReview
  }
}