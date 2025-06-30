export type PageType = 'home' | 'study' | 'dashboard' | 'study-modules' | 'flashcards' | 'quizzes' | 'audio-lessons' | 'knowledge-tracker';

export interface NavigationProps {
  currentPage?: PageType;
  onNavigate?: (page: PageType) => void;
}

export interface StudyModule {
  id: string;
  title: string;
  description: string;
  progress: number;
  status: 'not-started' | 'in-progress' | 'completed';
  lastAccessed?: string;
  icon: string;
  variant: 'success' | 'neutral' | 'warning' | 'brand';
}

export interface FlashcardDeck {
  id: string;
  name: string;
  progress: number;
  dueCards: number;
  lastReviewed: string;
  icon: string;
  variant: 'success' | 'neutral' | 'warning' | 'brand';
}

export interface Quiz {
  id: string;
  name: string;
  score: string;
  dateTaken: string;
  timeSpent: string;
  icon: string;
  variant: 'success' | 'neutral' | 'warning' | 'brand';
}

export interface AudioLesson {
  id: string;
  title: string;
  duration: string;
  progress: number;
  lastPlayed: string;
  icon: string;
  variant: 'success' | 'neutral' | 'warning' | 'brand';
}

export interface KnowledgeTopic {
  id: string;
  name: string;
  mastery: number;
  lastReviewed: string;
  nextReview: string;
  icon: string;
  variant: 'success' | 'neutral' | 'warning' | 'brand';
  reviewUrgency: 'neutral' | 'warning' | 'error';
}