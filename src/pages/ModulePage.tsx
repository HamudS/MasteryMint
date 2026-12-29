import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ExternalLink, RotateCcw, Trash2 } from 'lucide-react';
import { STEP_LABELS, STEP_PROGRESS } from '../lib/steps';
import { QuizResult } from '../components/Results';
import { RunResult, Runner } from '../components/Study';
import { Button, Empty, Marked, Modal, RuledPanel, Spinner } from '../components/ui';
import { cx } from '../lib/cx';
import { MapData, MindMap } from '../components/Visuals';
import { useLoad } from '../hooks/useLoad';
import { plural } from '../lib/format';
import { go, href, Step, STEPS } from '../lib/router';
import { SessionItem } from '../services/daily';
import { deckStats, flashcardsService, isDue } from '../services/flashcards';
import { quizzesService } from '../services/quizzes';
import { studyModulesService } from '../services/studyModules';
import { studyPageContentService } from '../services/studyPageContent';
import { StudyModule, StudyPageContent } from '../types/database';

const NEXT_TEXT: Record<Step, string> = {
  read: 'Next: see how the ideas connect',
  map: 'Next: practise with flashcards',
  cards: 'Next: take the quiz',
  quiz: '',
};

const NextStep: React.FC<{ id: string; step: Step }> = ({ id, step }) => {
  const index = STEPS.indexOf(step);
  if (index === STEPS.length - 1) return null;
  return (
    <div className="mt-12 border-t border-line pt-6">
      <Button href={href(`module/${id}/${STEPS[index + 1]}`)} size="lg" iconRight={<ArrowRight className="size-5" aria-hidden />}>
        {NEXT_TEXT[step]}
      </Button>
    </div>
  );
};

const termsOf = (content: StudyPageContent) => content.terms ?? content.glossary?.map((entry) => entry.term) ?? [];

const mapOf = (module: StudyModule, content: StudyPageContent): MapData =>
  content.map ?? {
    center: module.title,
    branches: content.summary.keyPoints.map((point) => ({ title: point.title, idea: point.description, children: [] })),
  };

const ReadStep: React.FC<{ content: StudyPageContent }> = ({ content }) => {
  const terms = termsOf(content);
  return (
    <article className="flex max-w-read flex-col gap-12">
      <section className="flex flex-col gap-3">
        <h2 className="text-h2 font-semibold">In short</h2>
        <p className="text-lead leading-[2.05rem]">
          <Marked text={content.summary.simpleExplanation} terms={terms} />
        </p>
      </section>

      {content.summary.keyPoints.length > 0 && (
        <section className="flex flex-col gap-5">
          <h2 className="text-h2 font-semibold">Main ideas</h2>
          <div className="flex flex-col gap-6">
            {content.summary.keyPoints.map((point) => (
              <div key={point.title} className="border-l-[3px] border-mark pl-5">
                <h3 className="text-h3 font-semibold">{point.title}</h3>
                <p className="mt-1">
                  <Marked text={point.description} terms={terms} />
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {content.glossary && content.glossary.length > 0 && (
        <section className="flex flex-col gap-5">
          <h2 className="text-h2 font-semibold">Terms to know</h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            {content.glossary.map((entry) => (
              <div key={entry.term} className="ruled relative rounded-card px-5 pb-4 pt-[2.75rem] shadow-card">
                <dt className="absolute inset-x-5 top-0 flex h-11 items-center truncate font-display text-h3 font-semibold">{entry.term}</dt>
                <dd className="text-small leading-[2rem]">{entry.meaning}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </article>
  );
};

const resultLine = (result: RunResult, noun: string) => `You knew ${result.right} of ${plural(result.total, noun)} the first time.`;

const CardsStep: React.FC<{ module: StudyModule }> = ({ module }) => {
  const cards = useLoad(() => flashcardsService.getCards(module.id), [module.id]);
  const [run, setRun] = useState<SessionItem[] | null>(null);
  const [result, setResult] = useState<RunResult | null>(null);
  const [round, setRound] = useState(0);
  if (!cards) return <Spinner />;
  if (cards.length === 0) {
    return <Empty icon={<RotateCcw className="size-6" aria-hidden />} title="No flashcards here" text="This source didn’t have enough definitions or key terms to make cards. The quiz may still work." />;
  }
  const stats = deckStats(cards);

  const start = () => {
    const due = cards.filter((card) => isDue(card));
    setRun((due.length ? due : cards).map((card) => ({ kind: 'card', key: card.id, topic: module.title, card })));
    setResult(null);
    setRound(round + 1);
  };

  if (run && !result) {
    return (
      <div className="max-w-2xl">
        <Runner
          key={round}
          items={run}
          onRecord={(item, _right, rating) => {
            if (item.kind === 'card') flashcardsService.reviewCard(item.card.id, rating);
          }}
          onDone={(done) => {
            setResult(done);
            studyModulesService.updateProgress(module.id, STEP_PROGRESS.cards);
          }}
        />
      </div>
    );
  }

  if (result) {
    return (
      <div className="flex max-w-2xl flex-col gap-4">
        <h2 className="text-h1 font-semibold">Cards done</h2>
        <p className="text-lead text-ink-2">
          {resultLine(result, 'card')} {result.missed.length > 0 ? `The ${plural(result.missed.length, 'card')} you didn’t know come back tomorrow.` : 'Each one now waits a few days before it comes back.'}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button href={href(`module/${module.id}/quiz`)} size="lg" iconRight={<ArrowRight className="size-5" aria-hidden />}>
            Next: take the quiz
          </Button>
          <Button variant="secondary" size="lg" onClick={start}>
            Go again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <RuledPanel
        title={plural(stats.total, 'card')}
        actions={
          <Button size="lg" onClick={start}>
            {stats.due > 0 ? `Study ${plural(stats.due, 'card')}` : 'Study them all again'}
          </Button>
        }
      >
        <p>
          {stats.fresh === stats.total
            ? 'You haven’t seen these yet. Turn each one over, then say how well you knew it.'
            : `${stats.due} due now, ${stats.mastered} mastered. Cards you know well come back less often.`}
        </p>
      </RuledPanel>
      <details className="group">
        <summary className="cursor-pointer list-none font-bold underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
          <span className="group-open:hidden">See all {stats.total} cards</span>
          <span className="hidden group-open:inline">Hide the cards</span>
        </summary>
        <ol className="mt-4 divide-y divide-line rounded-panel border border-line bg-paper">
          {cards.map((card) => (
            <li key={card.id} className="grid gap-1 px-5 py-4 sm:grid-cols-2 sm:gap-6">
              <span className="font-bold">{card.front}</span>
              <span className="text-ink-2">{card.back}</span>
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
};

const QuizStep: React.FC<{ module: StudyModule; content: StudyPageContent }> = ({ module, content }) => {
  const questions = content.quiz.questions;
  const last = useLoad(async () => (await quizzesService.getQuizzes()).find((quiz) => quiz.id === module.id), [module.id]);
  const [running, setRunning] = useState(false);
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<RunResult | null>(null);

  if (questions.length === 0) {
    return <Empty icon={<RotateCcw className="size-6" aria-hidden />} title="No quiz for this one" text="The source was too short to make questions from. Try a longer document or a broader topic." />;
  }

  const start = () => {
    setResult(null);
    setRunning(true);
    setRound(round + 1);
  };

  if (running && !result) {
    return (
      <div className="max-w-2xl">
        <Runner
          key={round}
          retryMissed={false}
          items={questions.map((question) => ({ kind: 'question', key: `${module.id}:${question.id}`, topic: module.title, question, wasMissed: false }))}
          onRecord={() => undefined}
          onDone={async (done) => {
            await quizzesService.saveResult({ id: module.id, title: module.title }, done.answers, questions, done.seconds);
            await studyModulesService.updateProgress(module.id, STEP_PROGRESS.quiz);
            setResult(done);
          }}
        />
      </div>
    );
  }

  if (result) {
    return (
      <div className="max-w-2xl">
        <QuizResult
          result={result}
          finishedText="This study set is finished."
          actions={
            <>
              <Button href={href('today')} size="lg">
                Back to Today
              </Button>
              <Button variant="secondary" size="lg" onClick={start}>
                Take it again
              </Button>
            </>
          }
        />
      </div>
    );
  }

  return (
    <RuledPanel
      className="max-w-2xl"
      title={plural(questions.length, 'question')}
      actions={
        <Button size="lg" onClick={start}>
          {last?.completed_at ? 'Take it again' : 'Start the quiz'}
        </Button>
      }
    >
      <p>
        {last?.completed_at
          ? `Last time you got ${last.score} of ${last.total_questions}. Missed questions return in your daily session.`
          : 'Pick an answer to see if it’s right and where it came from. You can use the keys 1 to 4.'}
      </p>
    </RuledPanel>
  );
};

export default function ModulePage({ id, step }: { id: string; step: Step }) {
  const data = useLoad(async () => ({ module: await studyModulesService.getStudyModule(id), content: await studyPageContentService.getStudyPageContent(id) }), [id]);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (step === 'read' || step === 'map') studyModulesService.updateProgress(id, STEP_PROGRESS[step]);
  }, [id, step]);

  if (!data) return <Spinner />;
  const { module, content } = data;
  if (!module || !content) {
    return (
      <Empty
        icon={<ArrowLeft className="size-6" aria-hidden />}
        title="This study set isn’t here"
        text="It may have been deleted, or made in a different browser. Study sets are saved only in the browser that made them."
        action={<Button href={href('library')}>Go to your library</Button>}
      />
    );
  }

  const remove = async () => {
    await studyModulesService.remove(id);
    go('library');
  };

  return (
    <div>
      <a href={href('library')} className="mb-5 inline-flex items-center gap-1.5 text-small font-bold text-ink-2 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden />
        Library
      </a>
      <header className="mb-8 flex flex-col gap-3">
        <h1 className="text-[2.4rem] font-bold leading-[2.6rem] tracking-[-0.03em] sm:text-[3rem] sm:leading-[3.1rem]">{module.title}</h1>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-small text-ink-2">
          {content.source.url ? (
            <a href={content.source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-bold text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
              {content.source.label}
              <ExternalLink className="size-3.5" aria-hidden />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          ) : (
            <span>From {content.source.label}</span>
          )}
          {content.source.url && <span>Text under CC BY-SA</span>}
          <button type="button" onClick={() => setConfirming(true)} className="inline-flex items-center gap-1.5 font-bold hover:text-margin">
            <Trash2 className="size-4" aria-hidden />
            Delete
          </button>
        </div>
      </header>

      <nav aria-label="Steps" className="mb-10 border-b border-line">
        <ol className="grid grid-cols-4 sm:flex sm:gap-1">
          {STEPS.map((name, index) => {
            const active = name === step;
            const done = module.progress >= STEP_PROGRESS[name];
            return (
              <li key={name}>
                <a
                  href={href(`module/${id}/${name}`)}
                  aria-current={active ? 'step' : undefined}
                  className={cx(
                    '-mb-px flex h-16 flex-col items-center justify-center gap-1 border-b-[3px] text-small font-bold transition-colors sm:h-12 sm:flex-row sm:gap-2.5 sm:px-4 sm:text-body',
                    active ? 'border-ink text-ink' : 'border-transparent text-ink-2 hover:text-ink'
                  )}
                >
                  <span
                    className={cx(
                      'grid size-6 place-items-center rounded-full text-caption',
                      done ? 'bg-mint-ink text-paper' : active ? 'bg-ink text-paper' : 'bg-ink/[0.08] text-ink-2'
                    )}
                    aria-hidden
                  >
                    {done ? <Check className="size-3.5" /> : index + 1}
                  </span>
                  {STEP_LABELS[name]}
                  {done && <span className="sr-only">(done)</span>}
                </a>
              </li>
            );
          })}
        </ol>
      </nav>

      <div key={step}>
        {step === 'read' && <ReadStep content={content} />}
        {step === 'map' && <MindMap data={mapOf(module, content)} />}
        {step === 'cards' && <CardsStep module={module} />}
        {step === 'quiz' && <QuizStep module={module} content={content} />}
        {(step === 'read' || step === 'map') && <NextStep id={id} step={step} />}
      </div>

      <Modal open={confirming} onClose={() => setConfirming(false)} title="Delete this study set?">
        <p className="text-ink-2">
          “{module.title}” and its cards, quiz results and missed questions will be deleted from this browser. This can’t be undone.
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirming(false)}>
            Keep it
          </Button>
          <Button variant="danger" icon={<Trash2 className="size-4" aria-hidden />} onClick={remove}>
            Delete study set
          </Button>
        </div>
      </Modal>
    </div>
  );
}
