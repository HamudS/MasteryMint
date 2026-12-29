import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { ago } from '../lib/format';
import { href, STEPS } from '../lib/router';
import { nextStep, STEP_LABELS, STEP_PROGRESS } from '../lib/steps';
import { StudyModule } from '../types/database';
import { cx } from '../lib/cx';

const source = (module: StudyModule) => module.description.replace(/^Made from /, '').replace(/^Wikipedia: .*/, 'Wikipedia');

export const Steps: React.FC<{ module: StudyModule }> = ({ module }) => (
  <ol className="flex items-center gap-1" aria-label="Steps">
    {STEPS.map((step) => {
      const done = module.progress >= STEP_PROGRESS[step];
      return (
        <li key={step} className="flex items-center gap-1" aria-label={`${STEP_LABELS[step]}: ${done ? 'done' : 'not done'}`}>
          <span className={cx('h-1.5 w-6 rounded-full sm:w-8', done ? 'bg-mint-ink' : 'bg-ink/10')} />
        </li>
      );
    })}
  </ol>
);

export const ModuleRow: React.FC<{ module: StudyModule; featured?: boolean }> = ({ module, featured }) => {
  const step = nextStep(module);
  const target = href(`module/${module.id}/${step ?? 'read'}`);
  if (featured) {
    return (
      <a href={target} className="panel group flex flex-col gap-5 p-6 transition-colors hover:border-ink/40 sm:flex-row sm:items-center sm:p-7">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h3 className="text-h2 font-semibold">{module.title}</h3>
          <p className="text-small text-ink-2">
            From {source(module)}, opened {ago(module.updated_at)}
          </p>
          <div className="mt-1 flex items-center gap-3">
            <Steps module={module} />
            <span className="text-small text-ink-2">{step ? `Next: ${STEP_LABELS[step]}` : 'Finished'}</span>
          </div>
        </div>
        <span className="inline-flex h-11 items-center gap-2 self-start rounded-control bg-ink px-4 font-bold text-paper group-hover:bg-ink/90 sm:self-center">
          {step ? 'Continue' : 'Review'}
          <ArrowRight className="size-[1.1em]" aria-hidden />
        </span>
      </a>
    );
  }
  return (
    <a href={target} className="flex items-center gap-4 rounded-panel border border-line bg-paper px-5 py-4 transition-colors hover:border-ink/40">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate font-display text-h3 font-semibold">{module.title}</span>
        <span className="truncate text-small text-ink-2">From {source(module)}</span>
      </div>
      <div className="hidden shrink-0 items-center gap-3 sm:flex">
        <Steps module={module} />
      </div>
      <span className={cx('shrink-0 text-small font-bold', step ? 'text-ink' : 'text-mint-ink')}>
        {step ? (
          STEP_LABELS[step]
        ) : (
          <span className="inline-flex items-center gap-1">
            <Check className="size-4" aria-hidden /> Done
          </span>
        )}
      </span>
    </a>
  );
};
