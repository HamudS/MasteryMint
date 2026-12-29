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
