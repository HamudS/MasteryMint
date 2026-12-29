export interface StudyModule {
  id: string
  title: string
  description: string
  progress: number
  status: 'not-started' | 'in-progress' | 'completed'
  created_at: string
  updated_at: string
}

export interface QuizQuestion {
  id: string
  question: string
  options: string[]
  correctAnswer: number
  /** The source sentence that holds the answer. */
  explanation?: string
}

export interface StudyPageContent {
  id: string
  module_id: string
  title: string
  source: {
    label: string
    url?: string
  }
  summary: {
    simpleExplanation: string
    keyPoints: Array<{
      title: string
      description: string
    }>
  }
  /** Older modules only. */
  diagrams?: {
    mindMap: string
    linearFlow: string
  }
  /** The terms the source keeps returning to, most important first. */
  terms?: string[]
  glossary?: Array<{ term: string; meaning: string }>
  map?: {
    center: string
    branches: Array<{ title: string; idea: string; children: string[] }>
  }
  flashcards: Array<{
    front: string
    back: string
  }>
  quiz: {
    questions: QuizQuestion[]
  }
  created_at: string
  updated_at: string
}

export interface FlashcardDeck {
  id: string
  name: string
  description?: string
  created_at: string
  updated_at: string
}

export interface Flashcard {
  id: string
  deck_id: string
  front: string
  back: string
  difficulty: number
  /** Days until the card comes back. */
  interval?: number
  last_reviewed?: string
  next_review?: string
  created_at: string
  updated_at: string
}

export interface Quiz {
  id: string
  title: string
  questions: QuizQuestion[]
  fromModule?: boolean
  score?: number
  total_questions?: number
  completed_at?: string
  time_spent?: number
  answers?: number[]
  created_at: string
  updated_at: string
}

export interface UserProgress {
  id: string
  topic: string
  mastery_level: number
  last_reviewed: string
  next_review: string
  study_time: number
  created_at: string
  updated_at: string
}
