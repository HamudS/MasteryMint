import { useState } from 'react';
import { Check, Layers } from 'lucide-react';
import { QuizResult } from '../components/Results';
import { FocusFrame } from '../components/Shell';
import { RunResult, Runner } from '../components/Study';
import { Button, Empty, Spinner } from '../components/ui';
import { useLoad } from '../hooks/useLoad';
import { plural } from '../lib/format';
import { studyStreak } from '../lib/localDb';
import { go, href } from '../lib/router';
import { dailyService, SessionItem } from '../services/daily';
import { flashcardsService, isDue } from '../services/flashcards';
import { quizzesService } from '../services/quizzes';
import { studyModulesService } from '../services/studyModules';
import { Quiz } from '../types/database';

interface Plan {
  title: string;
  items: SessionItem[];
  quiz?: Quiz;
}

const plan = async (mode: 'daily' | 'deck' | 'quiz', id?: string): Promise<Plan | null> => {
  if (mode === 'daily') return { title: 'Today’s session', items: await dailyService.buildSession() };
  if (mode === 'deck' && id) {
    const custom = (await flashcardsService.getDecks()).find((deck) => deck.id === id);
    const module = custom ? null : await studyModulesService.getStudyModule(id);
    const title = custom?.name ?? module?.title;
    if (!title) return null;
    const cards = await flashcardsService.getCards(id);
    const due = cards.filter((card) => isDue(card));
    return { title, items: (due.length ? due : cards).map((card) => ({ kind: 'card', key: card.id, topic: title, card })) };
  }
  const quiz = (await quizzesService.getQuizzes()).find((item) => item.id === id);
  if (!quiz) return null;
  return {
    title: quiz.title,
    quiz,
    items: quiz.questions.map((question) => ({ kind: 'question', key: `${quiz.id}:${question.id}`, topic: quiz.title, question, wasMissed: false })),
  };
};

const masteredCount = async () => {
  const decks = await flashcardsService.summaries();
  return { mastered: decks.reduce((sum, deck) => sum + deck.mastered, 0), total: decks.reduce((sum, deck) => sum + deck.total, 0) };
};

export default function Session({ mode, id }: { mode: 'daily' | 'deck' | 'quiz'; id?: string }) {
  const [round, setRound] = useState(0);
  const data = useLoad(() => plan(mode, id), [mode, id, round], false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [cards, setCards] = useState({ mastered: 0, total: 0 });
  const close = () => go(mode === 'daily' ? 'today' : 'practice');

  const again = () => {
    setResult(null);
    setRound(round + 1);
  };

  if (data === undefined) return <Spinner />;

  if (data === null || data.items.length === 0) {
    return (
      <FocusFrame title={data?.title ?? 'Session'} onClose={close}>
        <Empty
          icon={<Layers className="size-6" aria-hidden />}
          title={data === null ? 'This deck or quiz isn’t here' : 'Nothing to practise yet'}
          text={data === null ? 'It may have been deleted.' : 'Make a study set and your first session will be ready.'}
          action={<Button href={href(data === null ? 'practice' : 'new')}>{data === null ? 'Go to Practice' : 'Make a study set'}</Button>}
        />
      </FocusFrame>
    );
  }

  const done = async (finished: RunResult) => {
    if (mode === 'quiz' && data.quiz) {
      await quizzesService.saveResult(data.quiz, finished.answers, data.quiz.questions, finished.seconds);
      if (data.quiz.fromModule) await studyModulesService.updateProgress(data.quiz.id, 100);
    }
    if (mode === 'daily') dailyService.finish();
    setCards(await masteredCount());
    setResult(finished);
  };

  return (
    <FocusFrame title={data.title} onClose={close}>
      {!result ? (
        <Runner
          key={round}
          items={data.items}
          retryMissed={mode !== 'quiz'}
          onRecord={(item, right, rating) => {
            if (mode === 'daily') dailyService.record(item, right, rating);
            else if (item.kind === 'card') flashcardsService.reviewCard(item.card.id, rating);
          }}
          onDone={done}
        />
      ) : mode === 'quiz' ? (
        <QuizResult
          result={result}
          finishedText="Nice work."
          actions={
            <>
              <Button href={href('practice')} size="lg">
                Back to Practice
              </Button>
              <Button variant="secondary" size="lg" onClick={again}>
                Take it again
              </Button>
            </>
          }
        />
      ) : (
        <div className="pop flex flex-col gap-8">
          <div className="flex flex-col gap-3">
            <span className="grid size-14 place-items-center rounded-full bg-mark">
              <Check className="size-7" aria-hidden />
            </span>
            <h1 className="text-h1 font-semibold">{mode === 'daily' ? 'Done for today' : 'Deck done'}</h1>
            <p className="text-lead text-ink-2">
              You knew {result.right} of {plural(result.total, mode === 'daily' ? 'thing' : 'card')} the first time.
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-3">
            <div className="panel p-5">
              <dt className="text-small text-ink-2">Streak</dt>
              <dd className="font-display text-h1 font-semibold">{plural(studyStreak(), 'day')}</dd>
            </div>
            <div className="panel p-5">
              <dt className="text-small text-ink-2">Cards mastered</dt>
              <dd className="font-display text-h1 font-semibold">
                {cards.mastered}
                <span className="text-h3 text-ink-2"> of {cards.total}</span>
              </dd>
            </div>
          </dl>
          {result.missed.length > 0 && (
            <p className="border-l-[3px] border-margin/70 pl-4">
              {plural(result.missed.length, 'thing')} you missed, from {[...new Set(result.missed.map((item) => item.topic))].join(', ')}, will come back tomorrow.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button href={href(mode === 'daily' ? 'today' : 'practice')} size="lg">
              {mode === 'daily' ? 'Back to Today' : 'Back to Practice'}
            </Button>
            <Button variant="secondary" size="lg" onClick={again}>
              {mode === 'daily' ? 'Practise more' : 'Go again'}
            </Button>
          </div>
        </div>
      )}
    </FocusFrame>
  );
}
