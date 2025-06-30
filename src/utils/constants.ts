export const STUDY_MODULES = [
  {
    id: '1',
    title: 'Photosynthesis Explained',
    description: 'Last accessed 2 days ago',
    progress: 65,
    status: 'in-progress' as const,
    lastAccessed: '2 days ago',
    icon: 'leaf',
    variant: 'success' as const
  },
  {
    id: '2',
    title: 'Cell Biology Basics',
    description: 'Last accessed 1 week ago',
    progress: 100,
    status: 'completed' as const,
    lastAccessed: '1 week ago',
    icon: 'atom',
    variant: 'neutral' as const
  },
  {
    id: '3',
    title: 'Energy and Matter',
    description: 'Last accessed 3 days ago',
    progress: 45,
    status: 'in-progress' as const,
    lastAccessed: '3 days ago',
    icon: 'zap',
    variant: 'warning' as const
  }
];

export const FLASHCARD_DECKS = [
  {
    id: '1',
    name: 'Photosynthesis Basics',
    progress: 75,
    dueCards: 8,
    lastReviewed: '2 days ago',
    icon: 'leaf',
    variant: 'success' as const
  },
  {
    id: '2',
    name: 'Cell Biology',
    progress: 90,
    dueCards: 2,
    lastReviewed: 'Yesterday',
    icon: 'activity',
    variant: 'success' as const
  },
  {
    id: '3',
    name: 'Energy & ATP',
    progress: 45,
    dueCards: 12,
    lastReviewed: '5 days ago',
    icon: 'zap',
    variant: 'warning' as const
  }
];

export const QUIZ_HISTORY = [
  {
    id: '1',
    name: 'Biology Basics',
    score: '8/10',
    dateTaken: 'Today',
    timeSpent: '15 minutes',
    icon: 'book',
    variant: 'success' as const
  },
  {
    id: '2',
    name: 'Chemistry Quiz',
    score: '6/10',
    dateTaken: 'Yesterday',
    timeSpent: '20 minutes',
    icon: 'activity',
    variant: 'warning' as const
  }
];

export const AUDIO_LESSONS = [
  {
    id: '1',
    title: 'Introduction to Photosynthesis',
    duration: '6:42',
    progress: 75,
    lastPlayed: '2 days ago',
    icon: 'leaf',
    variant: 'success' as const
  },
  {
    id: '2',
    title: 'Cell Structure and Function',
    duration: '8:15',
    progress: 100,
    lastPlayed: 'Yesterday',
    icon: 'activity',
    variant: 'success' as const
  },
  {
    id: '3',
    title: 'Energy and ATP',
    duration: '12:30',
    progress: 0,
    lastPlayed: '-',
    icon: 'zap',
    variant: 'warning' as const
  }
];

export const KNOWLEDGE_TOPICS = [
  {
    id: '1',
    name: 'Cell Biology',
    mastery: 92,
    lastReviewed: '2 days ago',
    nextReview: 'In 5 days',
    icon: 'check',
    variant: 'success' as const,
    reviewUrgency: 'neutral' as const
  },
  {
    id: '2',
    name: 'Chemical Bonds',
    mastery: 65,
    lastReviewed: '5 days ago',
    nextReview: 'Due Today',
    icon: 'alert-circle',
    variant: 'warning' as const,
    reviewUrgency: 'error' as const
  },
  {
    id: '3',
    name: 'Photosynthesis',
    mastery: 78,
    lastReviewed: 'Yesterday',
    nextReview: 'Tomorrow',
    icon: 'clock',
    variant: 'neutral' as const,
    reviewUrgency: 'warning' as const
  }
];

export const CHART_DATA = [
  { Year: "2015", Psychology: 120, Business: 110, Biology: 100 },
  { Year: "2016", Psychology: 130, Business: 95, Biology: 105 },
  { Year: "2017", Psychology: 115, Business: 105, Biology: 110 },
  { Year: "2018", Psychology: 125, Business: 120, Biology: 90 },
  { Year: "2019", Psychology: 110, Business: 130, Biology: 85 },
  { Year: "2020", Psychology: 135, Business: 100, Biology: 95 },
  { Year: "2021", Psychology: 105, Business: 115, Biology: 120 },
  { Year: "2022", Psychology: 140, Business: 125, Biology: 130 },
];