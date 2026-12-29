import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, RotateCcw, X } from 'lucide-react';
import { nextInterval, Rating, whenLabel } from '../services/flashcards';
import { SessionItem } from '../services/daily';
import { Flashcard as Card, QuizQuestion } from '../types/database';
import { Bar, Button } from './ui';
import { cx } from '../lib/cx';

/** An index card that turns over to show the answer. */
export const IndexCard: React.FC<{ front: string; back: string; flipped: boolean; onFlip: () => void; tag?: string }> = ({ front, back, flipped, onFlip, tag }) => (
  <button
    type="button"
    onClick={onFlip}
    aria-label={flipped ? `Answer: ${back}. Turn the card back over` : `${front}. Turn the card over to see the answer`}
    className="flip block w-full text-left"
  >
    <div className={cx('flip-inner grid', flipped && 'is-flipped')}>
      <div className="flip-face ruled col-start-1 row-start-1 min-h-[14.8rem] rounded-card px-6 pb-8 shadow-lift sm:min-h-[16.8rem] sm:px-10">
        <span className="flex h-11 items-center text-caption text-ink-2">{tag}</span>
        <span className="mt-[2.05rem] block font-display text-[1.4rem] font-semibold leading-[2rem] tracking-[-0.015em] sm:text-[1.7rem]">{front}</span>
      </div>
      <div className="flip-face flip-back ruled col-start-1 row-start-1 min-h-[14.8rem] rounded-card px-6 pb-8 shadow-lift sm:min-h-[16.8rem] sm:px-10">
        <span className="flex h-11 items-center text-caption text-ink-2">Answer</span>
        <span className="mt-[2.05rem] block text-lead leading-[2rem]">{back}</span>
      </div>
    </div>
  </button>
);

/** The sentence an answer came from, written like a note in the margin. */
export const SourceNote: React.FC<{ text?: string }> = ({ text }) =>
  text ? (
    <div className="border-l-[3px] border-margin/70 pl-4">
      <p className="text-caption font-bold text-ink-2">From the source</p>
      <p className="text-ink">{text}</p>
    </div>
  ) : null;

const LETTERS = ['A', 'B', 'C', 'D'];

export const Question: React.FC<{ question: QuizQuestion; picked: number | null; onPick: (index: number) => void }> = ({ question, picked, onPick }) => (
  <div className="flex flex-col gap-6">
    <h2 className={cx('font-semibold', question.question.length > 140 ? 'text-h3' : 'text-h2')}>{question.question}</h2>
    <div className="flex flex-col gap-2.5" role="group" aria-label="Answers">
      {question.options.map((option, index) => {
        const answered = picked !== null;
        const right = index === question.correctAnswer;
        const chosen = picked === index;
        return (
          <button
            key={option}
            type="button"
            disabled={answered}
            onClick={() => onPick(index)}
            className={cx(
              'group flex min-h-14 w-full items-center gap-4 rounded-control border px-4 py-3 text-left font-bold transition-[border,background]',
              !answered && 'border-line bg-paper hover:border-ink/50',
              answered && right && 'border-mint-ink/50 bg-mark/40',
              answered && chosen && !right && 'border-margin/60 bg-margin/[0.07]',
              answered && !right && !chosen && 'border-line bg-paper opacity-60'
            )}
          >
            <span
              className={cx(
                'grid size-8 shrink-0 place-items-center rounded-[7px] border text-small',
                answered && right ? 'border-transparent bg-mint-ink text-paper' : answered && chosen ? 'border-transparent bg-margin text-paper' : 'border-line text-ink-2'
              )}
              aria-hidden
            >
              {answered && right ? <Check className="size-4" /> : answered && chosen ? <X className="size-4" /> : LETTERS[index]}
            </span>
            <span className={cx(answered && chosen && !right && 'line-through decoration-margin/70')}>{option}</span>
            {answered && right && <span className="sr-only">(correct answer)</span>}
            {answered && chosen && !right && <span className="sr-only">(your answer)</span>}
          </button>
        );
      })}
    </div>
  </div>
);

export interface RunResult {
  total: number;
  right: number;
  missed: SessionItem[];
  /** Picked option per question, in the order given. */
  answers: number[];
  seconds: number;
}

interface RunnerProps {
  items: SessionItem[];
  /** Called once for each item's first answer. */
  onRecord: (item: SessionItem, right: boolean, rating: Rating, picked?: number) => void;
  onDone: (result: RunResult) => void;
  /** Ask missed items once more at the end. */
  retryMissed?: boolean;
  /** Show the progress bar and counter. */
  showProgress?: boolean;
}

interface Step {
  item: SessionItem;
  again: boolean;
}

export const Runner: React.FC<RunnerProps> = ({ items, onRecord, onDone, retryMissed = true, showProgress = true }) => {
  const [steps, setSteps] = useState<Step[]>(() => items.map((item) => ({ item, again: false })));
  const [position, setPosition] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [missed, setMissed] = useState<SessionItem[]>([]);
  const [answers, setAnswers] = useState<number[]>([]);
  const started = useRef(Date.now());
  const pending = useRef<{ nextMissed: SessionItem[]; nextSteps: Step[]; nextAnswers: number[] } | null>(null);
  const step = steps[position];

  const finish = useCallback(
    (finalMissed: SessionItem[], finalAnswers: number[]) => {
      onDone({
        total: items.length,
        right: items.length - finalMissed.length,
        missed: finalMissed,
        answers: finalAnswers,
        seconds: Math.round((Date.now() - started.current) / 1000),
      });
    },
    [items.length, onDone]
  );

  const advance = useCallback(
    (nextMissed = missed, nextSteps = steps, nextAnswers = answers) => {
      if (position + 1 >= nextSteps.length) {
        finish(nextMissed, nextAnswers);
        return;
      }
      setPosition(position + 1);
      setPicked(null);
      setFlipped(false);
    },
    [answers, finish, missed, position, steps]
  );

  const settle = (right: boolean, rating: Rating, choice?: number) => {
    if (!step) return { nextMissed: missed, nextSteps: steps, nextAnswers: answers };
    let nextMissed = missed;
    let nextSteps = steps;
    let nextAnswers = answers;
    if (!step.again) {
      onRecord(step.item, right, rating, choice);
      if (choice !== undefined) {
        nextAnswers = [...answers, choice];
        setAnswers(nextAnswers);
      }
      if (!right) {
        nextMissed = [...missed, step.item];
        setMissed(nextMissed);
        if (retryMissed) {
          nextSteps = [...steps, { item: step.item, again: true }];
          setSteps(nextSteps);
        }
      }
    }
    return { nextMissed, nextSteps, nextAnswers };
  };

  const pick = (index: number) => {
    if (picked !== null || step?.item.kind !== 'question') return;
    setPicked(index);
    const right = index === step.item.question.correctAnswer;
    pending.current = settle(right, right ? 4 : 0, index);
  };

  const rate = (rating: Rating) => {
    const { nextMissed, nextSteps, nextAnswers } = settle(rating > 0, rating);
    advance(nextMissed, nextSteps, nextAnswers);
  };

  const goOn = () => {
    const saved = pending.current;
    pending.current = null;
    if (saved) advance(saved.nextMissed, saved.nextSteps, saved.nextAnswers);
    else advance();
  };

  // Keyboard: space turns a card, 1-3 rate it, 1-4 or A-D answer, Enter moves on
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!step || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement;
      if (target.closest('input, textarea, select')) return;
      if (step.item.kind === 'card') {
        if (event.key === ' ' && !target.closest('button')) {
          event.preventDefault();
          setFlipped((value) => !value);
        }
        if (flipped && ['1', '2', '3'].includes(event.key)) rate(([0, 2, 4] as Rating[])[Number(event.key) - 1]);
      } else if (picked === null) {
        const index = ['1', '2', '3', '4'].indexOf(event.key) >= 0 ? Number(event.key) - 1 : LETTERS.indexOf(event.key.toUpperCase());
        if (index >= 0 && index < step.item.question.options.length) pick(index);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!step) return null;
  const { item, again } = step;

  return (
    <div className="flex flex-col gap-7">
      {showProgress && (
        <div className="flex items-center gap-4">
          <Bar value={(position / steps.length) * 100} label="Session progress" />
          <span className="shrink-0 text-small font-bold text-ink-2">
            {position + 1} of {steps.length}
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-small text-ink-2">
        <span className="font-bold text-ink">{item.topic}</span>
        {(again || (item.kind === 'question' && item.wasMissed)) && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-margin/10 px-2.5 py-0.5 font-bold text-margin">
            <RotateCcw className="size-3.5" aria-hidden />
            {again ? 'One more try' : 'You missed this before'}
          </span>
        )}
      </div>

      {item.kind === 'card' ? (
        <div key={`${position}`} className="pop flex flex-col gap-6">
          <IndexCard front={item.card.front} back={item.card.back} flipped={flipped} onFlip={() => setFlipped(!flipped)} tag={`Card ${position + 1}`} />
          {flipped ? (
            <div className="flex flex-col gap-3">
              <p className="text-small font-bold text-ink-2">How well did you know it?</p>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {([
                  [0, 'Didn’t know'],
                  [2, 'Almost'],
                  [4, 'Knew it'],
                ] as Array<[Rating, string]>).map(([rating, label], index) => (
                  <button
                    key={rating}
                    type="button"
                    onClick={() => rate(rating)}
                    className={cx(
                      'flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-control border px-2 py-2 text-center transition-[border,background]',
                      rating === 0 && 'border-margin/35 bg-paper hover:bg-margin/[0.06]',
                      rating === 2 && 'border-line bg-paper hover:border-ink/40',
                      rating === 4 && 'border-mint-ink/40 bg-mark/40 hover:bg-mark/60'
                    )}
                  >
                    <span className="font-bold">{label}</span>
                    <span className="text-caption text-ink-2">
                      {again ? 'once more' : `Back ${whenLabel(nextInterval(item.card as Card, rating))}`}
                      <span className="hidden sm:inline"> · {index + 1}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Button size="lg" onClick={() => setFlipped(true)}>
                Show answer
              </Button>
              <p className="hidden text-center text-caption text-ink-2 sm:block">Or press space. Then 1, 2 or 3 to answer.</p>
            </div>
          )}
        </div>
      ) : (
        <div key={`${position}`} className="pop flex flex-col gap-6">
          <Question question={item.question} picked={picked} onPick={pick} />
          {picked !== null && (
            <div className="flex flex-col gap-5" role="status">
              <p className={cx('text-lead font-bold', picked === item.question.correctAnswer ? 'text-mint-ink' : 'text-margin')}>
                {picked === item.question.correctAnswer
                  ? again || item.wasMissed
                    ? 'Got it this time.'
                    : 'Right.'
                  : `Not quite. It’s ${item.question.options[item.question.correctAnswer]}.`}
              </p>
              <SourceNote text={item.question.explanation} />
              <Button size="lg" iconRight={<ArrowRight className="size-5" aria-hidden />} onClick={goOn} className="self-start" data-next>
                {position + 1 >= steps.length && !(retryMissed && picked !== item.question.correctAnswer && !again) ? 'See results' : 'Next'}
              </Button>
              <FocusNext />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/** Moves keyboard focus to the Next button once it appears. */
const FocusNext: React.FC = () => {
  useEffect(() => {
    const button = document.querySelector<HTMLButtonElement>('[data-next]');
    button?.focus({ preventScroll: true });
  }, []);
  return null;
};
