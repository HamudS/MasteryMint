import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Creator } from '../components/Creator';
import { Logo } from '../components/Shell';
import { IndexCard, Question, SourceNote } from '../components/Study';
import { Button, Marked, RuledPanel } from '../components/ui';
import { cx } from '../lib/cx';
import { RadialMap, TreeMap } from '../components/Visuals';
import { useMedia } from '../hooks/useMedia';
import { db } from '../lib/localDb';
import { href } from '../lib/router';
import { nextInterval, Rating, whenLabel } from '../services/flashcards';
import { StudyModule } from '../types/database';

const DEMO_CARDS = [
  { front: 'Where in a plant cell does photosynthesis happen?', back: 'In the chloroplasts, the small green parts of leaf cells that hold chlorophyll.' },
  { front: 'What gas do plants release during photosynthesis?', back: 'Oxygen. It comes from splitting water molecules.' },
  { front: 'What is glucose for?', back: 'It stores the captured light energy as food the plant can use later.' },
];

const DEMO_MAP = {
  center: 'Photosynthesis',
  branches: [
    { title: 'Light reactions', idea: 'Chlorophyll captures light and uses its energy to split water, releasing oxygen.', children: ['Chlorophyll', 'Water splitting'] },
    { title: 'Calvin cycle', idea: 'The plant uses that energy to turn carbon dioxide into glucose.', children: ['Carbon fixation', 'Glucose'] },
    { title: 'Where it happens', idea: 'Photosynthesis takes place in the chloroplasts of leaf cells.', children: ['Chloroplasts', 'Leaves'] },
    { title: 'What affects it', idea: 'More light, carbon dioxide and warmth speed it up, up to a limit.', children: ['Light', 'Temperature'] },
  ],
};

const DEMO_QUESTION = {
  id: 'demo',
  question: 'Which word completes this? “Photosynthesis takes place in the _____, which contain chlorophyll.”',
  options: ['Mitochondria', 'Chloroplasts', 'Ribosomes', 'Nucleus'],
  correctAnswer: 1,
  explanation: 'Photosynthesis takes place in the chloroplasts, which contain chlorophyll.',
};

/** A small deck the visitor can actually study from the hero. */
const DemoDeck: React.FC = () => {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [note, setNote] = useState('');
  const card = DEMO_CARDS[index % DEMO_CARDS.length];

  const rate = (rating: Rating) => {
    setNote(rating === 0 ? 'That card comes back tomorrow.' : `That card comes back ${whenLabel(nextInterval({}, rating))}.`);
    setFlipped(false);
    setIndex(index + 1);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="relative">
        <div className="absolute inset-x-4 -bottom-3 top-4 rotate-[2.5deg] rounded-card border border-line bg-paper shadow-card" aria-hidden />
        <div className="absolute inset-x-2 -bottom-1.5 top-2 -rotate-[1.5deg] rounded-card border border-line bg-paper shadow-card" aria-hidden />
        <div key={index} className="pop relative">
          <IndexCard front={card.front} back={card.back} flipped={flipped} onFlip={() => setFlipped(!flipped)} tag="Photosynthesis" />
        </div>
      </div>
      <div className="flex min-h-[5.5rem] flex-col gap-2 pt-2">
        {flipped ? (
          <div className="grid grid-cols-3 gap-2">
            {([
              [0, 'Didn’t know'],
              [2, 'Almost'],
              [4, 'Knew it'],
            ] as Array<[Rating, string]>).map(([rating, label]) => (
              <button
                key={rating}
                type="button"
                onClick={() => rate(rating)}
                className={cx(
                  'flex min-h-14 flex-col items-center justify-center rounded-control border px-2 text-center',
                  rating === 4 ? 'border-mint-ink/40 bg-mark/40 hover:bg-mark/60' : rating === 0 ? 'border-margin/35 bg-paper hover:bg-margin/[0.06]' : 'border-line bg-paper hover:border-ink/40'
                )}
              >
                <span className="text-small font-bold">{label}</span>
                <span className="text-caption text-ink-2">{rating === 0 ? 'tomorrow' : whenLabel(nextInterval({}, rating))}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-small text-ink-2" aria-live="polite">
            {note || 'Try it: turn the card over, then say how well you knew it.'}
          </p>
        )}
      </div>
    </div>
  );
};

const Output: React.FC<{ title: string; text: string; className?: string; children: React.ReactNode }> = ({ title, text, className, children }) => (
  <section className={cx('panel flex flex-col gap-5 p-5 sm:p-7', className)}>
    <div className="flex flex-col gap-1">
      <h3 className="text-h3 font-semibold">{title}</h3>
      <p className="text-small text-ink-2">{text}</p>
    </div>
    <div className="flex flex-1 flex-col">{children}</div>
  </section>
);

const REVIEWS = [
  { day: 0, title: 'Day 0', text: 'You learn it' },
  { day: 4, title: 'Day 4', text: 'First review' },
  { day: 14, title: 'Day 14', text: 'Second review' },
  { day: 39, title: 'Day 39', text: 'Mastered' },
];

export const Landing: React.FC = () => {
  const wide = useMedia('(min-width: 768px)');
  const [openBranch, setOpenBranch] = useState(0);
  const own = db.all<StudyModule>('study_modules').filter((module) => module.description !== 'A sample module to explore').length;

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex h-20 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <Button href={href(own ? 'today' : 'library')} variant="secondary" size="sm">
          {own ? 'Open your study space' : 'Open the app'}
        </Button>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl gap-12 px-4 pb-20 pt-8 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:pt-14">
          <div className="flex flex-col gap-8">
            <h1 className="max-w-[12ch] text-display font-bold">Turn what you read into what you remember.</h1>
            <p className="max-w-[34rem] text-lead text-ink-2">
              Give MasteryMint a topic, your notes or a PDF. It writes a summary, maps the ideas, and makes flashcards and a quiz. Then it brings each one back just before you’d forget it.
            </p>
            <Creator large />
            <p className="text-small text-ink-2">Free, with no account. Files are read in your browser and never uploaded.</p>
          </div>
          <div className="lg:pt-6">
            <DemoDeck />
          </div>
        </section>

        <section className="border-y border-line bg-paper/60 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="mb-3 max-w-2xl text-h1 font-semibold">One article becomes a whole study set</h2>
            <p className="mb-10 max-w-read text-ink-2">Every summary line, card and question comes from the source itself, so nothing is made up. Each one links back to the sentence it came from.</p>
            <div className="grid gap-4 md:grid-cols-2">
              <Output title="A summary with key terms marked" text="The opening ideas, with the words the source keeps returning to highlighted.">
                <p className="text-lead leading-[2.1rem]">
                  <Marked
                    text="Photosynthesis is how plants turn sunlight into food. Chlorophyll in the leaves captures the light, and the plant uses it to make glucose from water and carbon dioxide, releasing oxygen."
                    terms={['chlorophyll', 'glucose', 'carbon dioxide', 'oxygen']}
                  />
                </p>
              </Output>
              <Output title="Index cards that come back on time" text="Cards you know move further away. Cards you miss come back tomorrow.">
                <IndexCard front="What does chlorophyll absorb?" back="Light energy." flipped={false} onFlip={() => undefined} tag="Card 3" />
              </Output>
              <Output title="A map of how the ideas connect" text="Each section becomes a branch, with the terms it mentions around it." className="md:col-span-2">
                {wide ? <RadialMap data={DEMO_MAP} selected={0} /> : <TreeMap data={DEMO_MAP} selected={openBranch} onSelect={(index) => setOpenBranch(index === openBranch ? -1 : index)} />}
              </Output>
              <Output title="A quiz that explains every answer" text="See the right answer and the sentence it came from." className="md:col-span-2">
                <div className="grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-end">
                  <Question question={DEMO_QUESTION} picked={0} onPick={() => undefined} />
                  <SourceNote text={DEMO_QUESTION.explanation} />
                </div>
              </Output>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div className="flex flex-col gap-4">
              <h2 className="text-h1 font-semibold">Each review pushes the next one further out</h2>
              <p className="max-w-read text-ink-2">
                Memory fades fast at first, then slower. So MasteryMint asks you again after a few days, then after a week or two, then after a month. Missed questions come back the next day until you get them right.
              </p>
              <p className="max-w-read text-ink-2">A daily session mixes everything that’s due into about five minutes.</p>
            </div>
            <ol className="relative flex flex-col gap-8 sm:flex-row sm:gap-0" aria-label="An example review schedule">
              <span className="absolute left-[0.6rem] top-2 h-[calc(100%-1rem)] w-0.5 bg-ink/15 sm:left-0 sm:top-[0.6rem] sm:h-0.5 sm:w-full" aria-hidden />
              {REVIEWS.map((review, index) => (
                <li key={review.day} className="relative flex items-start gap-4 sm:flex-1 sm:flex-col sm:gap-3">
                  <span
                    className={cx('relative z-10 grid size-5 shrink-0 place-items-center rounded-full border-2', index === REVIEWS.length - 1 ? 'border-mint-ink bg-mark' : 'border-ink bg-paper')}
                    aria-hidden
                  />
                  <span className="flex flex-col">
                    <span className="font-display text-h3 font-semibold">{review.title}</span>
                    <span className="text-small text-ink-2">{review.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <RuledPanel
            title="What do you want to learn today?"
            actions={
              <Button href={href('new')} size="lg" iconRight={<ArrowRight className="size-5" aria-hidden />}>
                Make your first study set
              </Button>
            }
          >
            <p>A topic, a page of notes or a PDF is enough to start.</p>
          </RuledPanel>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-small text-ink-2 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            Made by <a className="font-bold text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink" href="https://hamuds.github.io/">Mohammed Seid Adem</a>.{' '}
            <a className="font-bold text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink" href="https://github.com/HamudS/MasteryMint">Source code</a>
          </p>
          <p>Topics come from Wikipedia, under the CC BY-SA licence.</p>
        </div>
      </footer>
    </div>
  );
};
