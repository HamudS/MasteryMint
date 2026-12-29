import React from 'react';
import { plural } from '../lib/format';
import { RunResult, SourceNote } from './Study';
import { Ring } from './ui';

export const QuizResult: React.FC<{ result: RunResult; finishedText: string; actions: React.ReactNode }> = ({ result, finishedText, actions }) => {
  const score = result.total ? Math.round((result.right / result.total) * 100) : 0;
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
        <Ring value={score} label={`${score}% correct`}>
          <span className="font-display text-h2 font-semibold">{score}%</span>
        </Ring>
        <div className="flex flex-col gap-2">
          <h2 className="text-h1 font-semibold">{score === 100 ? 'Every answer right' : score >= 70 ? 'Well done' : 'Good start'}</h2>
          <p className="text-ink-2">
            {result.right} of {plural(result.total, 'question')} right.{' '}
            {result.missed.length > 0 ? 'The ones you missed come back in your daily session tomorrow.' : finishedText}
          </p>
        </div>
      </div>
      {result.missed.length > 0 && (
        <section className="flex flex-col gap-4">
          <h3 className="text-h3 font-semibold">To go over</h3>
          <ol className="flex flex-col gap-3">
            {result.missed.map((item) =>
              item.kind === 'question' ? (
                <li key={item.key} className="panel flex flex-col gap-3 p-5">
                  <p className="font-bold">{item.question.question}</p>
                  <p>
                    Answer: <span className="mark font-bold">{item.question.options[item.question.correctAnswer]}</span>
                  </p>
                  <SourceNote text={item.question.explanation} />
                </li>
              ) : null
            )}
          </ol>
        </section>
      )}
      <div className="flex flex-wrap gap-2">{actions}</div>
    </div>
  );
};
