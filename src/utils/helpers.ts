export const formatProgress = (progress: number): string => {
  return `${progress}%`;
};

export const getProgressColor = (progress: number): 'success' | 'warning' | 'error' => {
  if (progress >= 80) return 'success';
  if (progress >= 60) return 'warning';
  return 'error';
};

export const formatDuration = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
};

export const getTimeAgo = (date: string): string => {
  // Simple time ago implementation
  return date;
};

export const getReviewUrgency = (nextReview: string): 'neutral' | 'warning' | 'error' => {
  if (nextReview.includes('Due Today') || nextReview.includes('Overdue')) {
    return 'error';
  }
  if (nextReview.includes('Tomorrow') || nextReview.includes('1 day')) {
    return 'warning';
  }
  return 'neutral';
};