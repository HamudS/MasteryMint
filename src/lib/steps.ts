import { StudyModule } from '../types/database';
import { Step, STEPS } from './router';

export const STEP_LABELS: Record<Step, string> = { read: 'Read', map: 'Map', cards: 'Cards', quiz: 'Quiz' };
export const STEP_PROGRESS: Record<Step, number> = { read: 25, map: 50, cards: 75, quiz: 100 };

/** The first step not finished yet. */
export const nextStep = (module: StudyModule): Step | null => STEPS.find((step) => module.progress < STEP_PROGRESS[step]) ?? null;

