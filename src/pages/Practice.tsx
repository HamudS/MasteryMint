import React, { useState } from 'react';
import { ArrowRight, Plus, Trash2, X } from 'lucide-react';
import { Bar, Button, Field, inputClass, Modal, PageTitle, RuledPanel, Segmented, Spinner } from '../components/ui';
import { cx } from '../lib/cx';
import { useLoad } from '../hooks/useLoad';
import { ago, plural } from '../lib/format';
import { go, href } from '../lib/router';
import { dailyService, mistakesService } from '../services/daily';
import { flashcardsService } from '../services/flashcards';
import { createQuestions, MaterialError } from '../services/material';
import { Difficulty } from '../services/material/generate';
import { quizzesService } from '../services/quizzes';

const load = async () => ({
  decks: await flashcardsService.summaries(),
  quizzes: await quizzesService.getQuizzes(),
  missed: mistakesService.due().length,
  done: dailyService.doneToday(),
});

const DeckBuilder: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const [name, setName] = useState('');
  const [cards, setCards] = useState([{ front: '', back: '' }, { front: '', back: '' }]);
  const filled = cards.filter((card) => card.front.trim() && card.back.trim());
  const save = async () => {
    await flashcardsService.createDeck({ name: name.trim() }, filled.map((card) => ({ front: card.front.trim(), back: card.back.trim() })));
    setName('');
    setCards([{ front: '', back: '' }, { front: '', back: '' }]);
    onClose();
  };
  const update = (index: number, side: 'front' | 'back', value: string) => setCards(cards.map((card, at) => (at === index ? { ...card, [side]: value } : card)));
  return (
    <Modal open={open} onClose={onClose} title="Make your own deck" wide>
      <div className="flex flex-col gap-5">
        <Field label="Deck name">
          <input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} placeholder="For example, Spanish verbs" />
        </Field>
        <ol className="flex flex-col gap-3">
          {cards.map((card, index) => (
            <li key={index} className="grid gap-2 rounded-control border border-line p-3 sm:grid-cols-[1fr_1fr_auto]">
              <input className={inputClass} aria-label={`Card ${index + 1} question`} placeholder="Question" value={card.front} onChange={(event) => update(index, 'front', event.target.value)} />
              <input className={inputClass} aria-label={`Card ${index + 1} answer`} placeholder="Answer" value={card.back} onChange={(event) => update(index, 'back', event.target.value)} />
              <button
                type="button"
                aria-label={`Remove card ${index + 1}`}
                disabled={cards.length === 1}
                onClick={() => setCards(cards.filter((_, at) => at !== index))}
                className="grid h-11 w-11 place-items-center justify-self-end rounded-control text-ink-2 hover:bg-ink/[0.06] hover:text-ink disabled:opacity-30"
              >
                <X className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="quiet" size="sm" icon={<Plus className="size-4" aria-hidden />} onClick={() => setCards([...cards, { front: '', back: '' }])}>
            Add a card
          </Button>
          <Button onClick={save} disabled={!name.trim() || filled.length === 0}>
            Save deck with {plural(filled.length, 'card')}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

const QuizMaker: React.FC = () => {
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState<'5' | '10' | '15'>('10');
  const [level, setLevel] = useState<Difficulty>('medium');
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const make = async () => {
    setWorking(true);
    setError('');
    try {
      const questions = await createQuestions(topic.trim(), Number(count), level);
      const quiz = await quizzesService.createQuiz(topic.trim(), questions);
      go(`session/quiz/${quiz.id}`);
    } catch (err) {
      setError(err instanceof MaterialError ? err.message : 'Couldn’t make that quiz. Try again.');
      setWorking(false);
    }
  };
  return (
    <form
      className="panel flex flex-col gap-5 p-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (topic.trim()) make();
      }}
    >
      <div>
        <h2 className="text-h3 font-semibold">Quiz me on any topic</h2>
        <p className="text-small text-ink-2">Questions come from the Wikipedia article. Missed ones join your daily session.</p>
      </div>
      <Field label="Topic">
        <input className={inputClass} value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="For example, Ancient Rome" />
      </Field>
      <div className="flex flex-wrap gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="text-small font-bold">Questions</span>
          <Segmented label="Number of questions" value={count} onChange={setCount} options={[{ value: '5', label: '5' }, { value: '10', label: '10' }, { value: '15', label: '15' }]} />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-small font-bold">Level</span>
          <Segmented label="Level" value={level} onChange={setLevel} options={[{ value: 'easy', label: 'Easy' }, { value: 'medium', label: 'Medium' }, { value: 'hard', label: 'Hard' }]} />
        </div>
      </div>
      {error && (
        <p className="border-l-[3px] border-margin pl-4 text-margin" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" loading={working} disabled={!topic.trim()} className="self-start">
        {working ? 'Making the quiz' : 'Make quiz'}
      </Button>
    </form>
  );
};

export default function Practice() {
  const data = useLoad(load, []);
  const [building, setBuilding] = useState(false);
  const [removing, setRemoving] = useState<{ kind: 'deck' | 'quiz'; id: string; name: string } | null>(null);
  if (!data) return <Spinner />;

  const remove = async () => {
    if (!removing) return;
    if (removing.kind === 'deck') await flashcardsService.removeDeck(removing.id);
    else await quizzesService.remove(removing.id);
    setRemoving(null);
  };

  return (
    <div className="flex flex-col gap-12">
      <PageTitle title="Practice" text="Review cards that are due, retake quizzes, or make new ones." />

      <a href={href('session')} className="group block rounded-card transition-transform hover:-translate-y-0.5">
        <RuledPanel
          title={data.done ? 'Another round' : 'Today’s session'}
          actions={
            <span className="inline-flex h-11 items-center gap-2 rounded-control bg-ink px-4 font-bold text-paper group-hover:bg-ink/90">
              Start
              <ArrowRight className="size-[1.1em]" aria-hidden />
            </span>
          }
        >
          <p>{data.missed > 0 ? `${plural(data.missed, 'missed question')} and due cards from every topic.` : 'Due cards and new questions from every topic, about five minutes.'}</p>
        </RuledPanel>
      </a>

      <section className="flex flex-col gap-4">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-h2 font-semibold">Flashcard decks</h2>
          <Button variant="secondary" size="sm" icon={<Plus className="size-4" aria-hidden />} onClick={() => setBuilding(true)}>
            Make your own
          </Button>
        </div>
        {data.decks.length === 0 ? (
          <p className="text-ink-2">Decks appear here once you make a study set.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {data.decks.map((deck) => (
              <li key={deck.id} className="flex flex-col gap-3 rounded-panel border border-line bg-paper px-5 py-4 sm:flex-row sm:items-center sm:gap-6">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="truncate font-display text-h3 font-semibold">{deck.name}</span>
                  <span className="text-small text-ink-2">
                    {plural(deck.total, 'card')}, last studied {ago(deck.lastReviewed)}
                    {!deck.fromModule && ', your own deck'}
                  </span>
                </div>
                <div className="flex w-full flex-col gap-1.5 sm:w-44">
                  <span className="text-caption text-ink-2">{deck.mastered} mastered</span>
                  <Bar value={deck.mastery} label={`${deck.name}: ${deck.mastery}% mastered`} />
                </div>
                <div className="flex items-center gap-2">
                  <Button href={href(`session/deck/${deck.id}`)} variant={deck.due > 0 ? 'primary' : 'secondary'} size="sm" className="min-w-[7.5rem]">
                    {deck.due > 0 ? `Review ${deck.due}` : 'Study again'}
                  </Button>
                  {!deck.fromModule && (
                    <button type="button" aria-label={`Delete ${deck.name}`} onClick={() => setRemoving({ kind: 'deck', id: deck.id, name: deck.name })} className="grid size-9 place-items-center rounded-control text-ink-2 hover:bg-margin/10 hover:text-margin">
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div className="flex flex-col gap-4">
          <h2 className="text-h2 font-semibold">Quizzes</h2>
          {data.quizzes.length === 0 ? (
            <p className="text-ink-2">Each study set comes with a quiz, and you can make one on any topic.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {data.quizzes.map((quiz) => {
                const score = quiz.completed_at ? Math.round(((quiz.score ?? 0) / (quiz.total_questions || 1)) * 100) : null;
                return (
                  <li key={quiz.id} className="flex items-center gap-4 rounded-panel border border-line bg-paper px-5 py-4">
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="truncate font-bold">{quiz.title}</span>
                      <span className="text-small text-ink-2">
                        {plural(quiz.questions.length, 'question')}
                        {score !== null ? `, last score ${score}%` : ', not taken yet'}
                      </span>
                    </div>
                    {score !== null && (
                      <span className={cx('hidden rounded-full px-2.5 py-0.5 text-small font-bold sm:inline', score >= 70 ? 'bg-mark/50' : 'bg-margin/10 text-margin')}>{score}%</span>
                    )}
                    <Button href={href(`session/quiz/${quiz.id}`)} variant="secondary" size="sm">
                      {score !== null ? 'Retake' : 'Take'}
                    </Button>
                    {!quiz.fromModule && (
                      <button type="button" aria-label={`Delete ${quiz.title}`} onClick={() => setRemoving({ kind: 'quiz', id: quiz.id, name: quiz.title })} className="grid size-9 place-items-center rounded-control text-ink-2 hover:bg-margin/10 hover:text-margin">
                        <Trash2 className="size-4" aria-hidden />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <QuizMaker />
      </section>

      <DeckBuilder open={building} onClose={() => setBuilding(false)} />
      <Modal open={removing !== null} onClose={() => setRemoving(null)} title={`Delete ${removing?.kind === 'deck' ? 'this deck' : 'this quiz'}?`}>
        <p className="text-ink-2">“{removing?.name}” will be deleted from this browser. This can’t be undone.</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setRemoving(null)}>
            Keep it
          </Button>
          <Button variant="danger" onClick={remove}>
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}
