import { useCallback, useEffect, useState } from 'react'
import { deckStats, flashcardsService } from '../services/flashcards'
import { studyModulesService } from '../services/studyModules'

export interface DeckSummary {
  id: string
  name: string
  fromModule: boolean
  total: number
  due: number
  mastery: number
  lastReviewed: string | null
}

/** Custom decks and the decks inside study modules, with their review state. */
export const useFlashcards = () => {
  const [decks, setDecks] = useState<DeckSummary[]>([])
  const [loading, setLoading] = useState(true)

  const refetch = useCallback(async () => {
    const custom = (await flashcardsService.getDecks()).map((deck) => ({ id: deck.id, name: deck.name, fromModule: false }))
    const modules = (await studyModulesService.getStudyModules()).map((module) => ({ id: module.id, name: module.title, fromModule: true }))
    const summaries: DeckSummary[] = []
    for (const deck of [...custom, ...modules]) {
      const stats = deckStats(await flashcardsService.getCards(deck.id))
      if (stats.total > 0) summaries.push({ ...deck, ...stats })
    }
    setDecks(summaries)
    setLoading(false)
  }, [])

  useEffect(() => {
    refetch()
  }, [refetch])

  const createDeck = async (deck: { name: string; description?: string }, cards: Array<{ front: string; back: string }>) => {
    await flashcardsService.createDeck(deck, cards)
    await refetch()
  }

  return { decks, loading, refetch, createDeck }
}
