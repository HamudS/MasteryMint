// project/src/types/database.ts

export interface StudyModule {
  id: string
  user_id: string
  title: string
  description: string
  progress: number
  status: 'not-started' | 'in-progress' | 'completed'
  created_at: string
  updated_at: string
}

export interface StudyPageContent {
  id: string
  module_id: string
  title: string
  summary: {
    simpleExplanation: string
    keyPoints: Array<{
      title: string
      description: string
      icon: string
    }>
  }
  diagrams: {
    mindMap: string
    linearFlow: string
    components: Array<{
      title: string
      description: string
      icon: string
    }>
  }
  flashcards: Array<{
    front: string
    back: string
  }>
  quiz: {
    questions: Array<{
      id: string
      question: string
      options: string[]
      correctAnswer: number
    }>
  }
  audio: {
    transcript: string
    duration: number
  }
  created_at: string
  updated_at: string
}

export interface FlashcardDeck {
  id: string
  user_id: string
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
  last_reviewed?: string
  next_review?: string
  created_at: string
  updated_at: string
}

export interface Quiz {
  id: string
  user_id: string
  title: string
  questions: any // JSON array of questions
  score?: number
  total_questions?: number
  completed_at?: string
  time_spent?: number
  created_at: string
  updated_at: string
}

export interface AudioLesson {
  id: string
  user_id: string
  title: string
  content: string
  duration: number
  progress: number
  last_played?: string
  created_at: string
  updated_at: string
}

export interface UserProgress {
  id: string
  user_id: string
  topic: string
  mastery_level: number
  last_reviewed: string
  next_review: string
  created_at: string
  updated_at: string
}