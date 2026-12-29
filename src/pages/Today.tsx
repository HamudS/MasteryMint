import React from 'react';
import { ArrowRight, Check, Flame } from 'lucide-react';
import { Creator } from '../components/Creator';
import { ModuleRow } from '../components/ModuleRow';
import { Bar, Button, RuledPanel, Spinner } from '../components/ui';
import { cx } from '../lib/cx';
import { useLoad } from '../hooks/useLoad';
import { useProfile } from '../hooks/useProfile';
import { plural, greeting } from '../lib/format';
import { activityByDay, dayKey, studyStreak } from '../lib/localDb';
import { href } from '../lib/router';
import { dailyService, mistakesService, SESSION_SIZE } from '../services/daily';
import { flashcardsService } from '../services/flashcards';
import { studyModulesService } from '../services/studyModules';

const load = async () => {
  const modules = await studyModulesService.getStudyModules();
  const decks = await flashcardsService.summaries();
  const missed = mistakesService.due().length;
  const due = decks.reduce((sum, deck) => sum + deck.due - deck.fresh, 0);
  const fresh = decks.reduce((sum, deck) => sum + deck.fresh, 0);
  const total = decks.reduce((sum, deck) => sum + deck.total, 0);
  const mastered = decks.reduce((sum, deck) => sum + deck.mastered, 0);
  const topics = new Set(decks.filter((deck) => deck.due > 0).map((deck) => deck.name));
  return {
    modules,
    missed,
    due,
    fresh,
    total,
    mastered,
    topics: topics.size,
    done: dailyService.doneToday(),
    streak: studyStreak(),
    activity: activityByDay(),
  };
};

/** Monday to Sunday of this week, marking the days with study. */
const Week: React.FC<{ activity: Record<string, number> }> = ({ activity }) => {
  const today = new Date();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  return (
    <ol className="flex gap-1.5" aria-label="This week">
      {Array.from({ length: 7 }, (_, index) => {
        const date = new Date(monday);
        date.setDate(monday.getDate() + index);
        const key = dayKey(date);
        const studied = (activity[key] ?? 0) > 0;
        const isToday = key === dayKey(today);
        const label = date.toLocaleDateString(undefined, { weekday: 'narrow' });
        return (
          <li key={key} className="flex flex-col items-center gap-1.5">
            <span
              className={cx(
                'grid size-8 place-items-center rounded-full border-2 text-paper',
                studied ? 'border-mint-ink bg-mint-ink' : isToday ? 'border-ink border-dashed' : 'border-ink/15'
              )}
              aria-label={`${date.toLocaleDateString(undefined, { weekday: 'long' })}: ${studied ? 'studied' : 'not studied'}`}
            >
              {studied && <Check className="size-4" aria-hidden />}
            </span>
            <span className={cx('text-caption', isToday ? 'font-bold text-ink' : 'text-ink-2')} aria-hidden>
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
};

export default function Today() {
  const { name } = useProfile();
  const data = useLoad(load, []);
  if (!data) return <Spinner />;

  const waiting = data.missed + data.due;
  const size = Math.min(SESSION_SIZE, waiting + data.fresh + 4);
  const current = data.modules.find((module) => module.status === 'in-progress') ?? data.modules.find((module) => module.status === 'not-started');

  if (data.modules.length === 0) {
    return (
      <div className="flex max-w-2xl flex-col gap-6">
        <h1 className="text-h1 font-semibold">{greeting()}{name ? `, ${name}` : ''}</h1>
        <p className="text-lead text-ink-2">Start with something you want to learn. A topic, your notes or a document all work.</p>
        <Creator large autoFocus />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-1">
        <p className="text-ink-2">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        <h1 className="text-h1 font-semibold">
          {greeting()}
          {name ? `, ${name}` : ''}
        </h1>
      </div>

      <section className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        {data.done ? (
          <RuledPanel
            label="Today’s session"
            title="You’re done for today"
            actions={
              <Button href={href('session')} variant="secondary">
                Practise more
              </Button>
            }
          >
            <p>Come back tomorrow to keep your streak. If you want more now, start another round.</p>
          </RuledPanel>
        ) : (
          <RuledPanel
            label="Today’s session"
            title={waiting > 0 ? `${plural(Math.min(waiting, SESSION_SIZE), 'thing')} to review` : 'Keep your memory fresh'}
            actions={
              <Button href={href('session')} size="lg" iconRight={<ArrowRight className="size-5" aria-hidden />}>
                Start session
              </Button>
            }
          >
            <p>
              {waiting > 0
                ? [data.missed > 0 && plural(data.missed, 'question') + ' you missed', data.due > 0 && plural(data.due, 'card') + ' due'].filter(Boolean).join(' and ') + ', mixed with new material.'
                : 'Nothing is due yet, so this round mixes new cards and questions from your study sets.'}
            </p>
            <p>About {Math.max(2, Math.round(size / 2))} minutes.</p>
          </RuledPanel>
        )}

        <div className="panel flex flex-col justify-between gap-6 p-6">
          <div className="flex items-center gap-3">
            <span className={cx('grid size-12 place-items-center rounded-full', data.streak > 0 ? 'bg-mark text-ink' : 'bg-ink/[0.06] text-ink-2')}>
              <Flame className="size-6" aria-hidden />
            </span>
            <div>
              <p className="font-display text-h2 font-semibold">{plural(data.streak, 'day')}</p>
              <p className="text-small text-ink-2">{data.streak > 0 ? 'in a row' : 'Study today to start a streak'}</p>
            </div>
          </div>
          <Week activity={data.activity} />
          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-small">
              <span className="font-bold">Cards mastered</span>
              <span className="text-ink-2">
                {data.mastered} of {data.total}
              </span>
            </div>
            <Bar value={data.total ? (data.mastered / data.total) * 100 : 0} label="Cards mastered" />
          </div>
        </div>
      </section>

      {current && (
        <section className="flex flex-col gap-4">
          <h2 className="text-h2 font-semibold">Pick up where you left off</h2>
          <ModuleRow module={current} featured />
        </section>
      )}

      <section className="flex flex-col gap-4">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-h2 font-semibold">Your study sets</h2>
          <a href={href('library')} className="text-small font-bold underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
            See all {data.modules.length}
          </a>
        </div>
        <div className="flex flex-col gap-2">
          {data.modules
            .filter((module) => module.id !== current?.id)
            .slice(0, 4)
            .map((module) => (
              <ModuleRow key={module.id} module={module} />
            ))}
          <a href={href('new')} className="flex h-16 items-center justify-center rounded-panel border border-dashed border-ink/25 font-bold text-ink-2 hover:border-ink/50 hover:text-ink">
            Make a new study set
          </a>
        </div>
      </section>
    </div>
  );
}
