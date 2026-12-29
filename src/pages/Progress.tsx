import React, { useState } from 'react';
import { ChartNoAxesColumn, Download } from 'lucide-react';
import { Bar, Button, Empty, PageTitle, Segmented, Spinner } from '../components/ui';
import { Heatmap, MasteryChart } from '../components/Visuals';
import { useLoad } from '../hooks/useLoad';
import { duration, plural, until } from '../lib/format';
import { activityByDay, studyStreak } from '../lib/localDb';
import { href } from '../lib/router';
import { mistakesService } from '../services/daily';
import { flashcardsService } from '../services/flashcards';
import { studyModulesService } from '../services/studyModules';
import { masteryByDay, userProgressService } from '../services/userProgress';

const load = async () => ({
  topics: await userProgressService.getUserProgress(),
  history: await userProgressService.getHistory(),
  stats: await userProgressService.getOverallStats(),
  decks: await flashcardsService.summaries(),
  modules: await studyModulesService.getStudyModules(),
  missed: mistakesService.all().sort((a, b) => a.due.localeCompare(b.due)),
  activity: activityByDay(),
  streak: studyStreak(),
});

const download = (name: string, text: string, type: string) => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const Stat: React.FC<{ label: string; value: React.ReactNode; note?: string }> = ({ label, value, note }) => (
  <div className="panel flex flex-col gap-1 p-5">
    <dt className="text-small text-ink-2">{label}</dt>
    <dd className="font-display text-h1 font-semibold">{value}</dd>
    {note && <dd className="text-caption text-ink-2">{note}</dd>}
  </div>
);

export default function Progress() {
  const data = useLoad(load, []);
  const [range, setRange] = useState<'30' | '90'>('30');
  if (!data) return <Spinner />;

  const studiedDays = Object.values(data.activity).filter((count) => count > 0).length;
  const mastered = data.decks.reduce((sum, deck) => sum + deck.mastered, 0);
  const cards = data.decks.reduce((sum, deck) => sum + deck.total, 0);
  const points = masteryByDay(data.history, Number(range));
  const moduleFor = (topic: string) => data.modules.find((module) => module.title === topic);

  const exportCsv = () => {
    const rows = [['Topic', 'Mastery (%)', 'Last reviewed', 'Next review'], ...data.topics.map((topic) => [topic.topic, String(topic.mastery_level), topic.last_reviewed.slice(0, 10), topic.next_review.slice(0, 10)])];
    download('masterymint-progress.csv', rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n'), 'text/csv');
  };

  if (studiedDays === 0 && data.topics.length === 0) {
    return (
      <div>
        <PageTitle title="Progress" />
        <Empty
          icon={<ChartNoAxesColumn className="size-6" aria-hidden />}
          title="Nothing to show yet"
          text="Study a few cards or take a quiz, and your streak, scores and review dates will appear here."
          action={<Button href={href('session')}>Start today’s session</Button>}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      <PageTitle
        title="Progress"
        text="Mastery comes from your latest quiz score on each topic. Cards count as mastered once they’re not due for three weeks."
        actions={
          data.topics.length > 0 && (
            <Button variant="secondary" size="sm" icon={<Download className="size-4" aria-hidden />} onClick={exportCsv}>
              Download as CSV
            </Button>
          )
        }
      />

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Streak" value={plural(data.streak, 'day')} />
        <Stat label="Days studied" value={studiedDays} note={data.stats.totalStudyTime ? `${duration(data.stats.totalStudyTime)} in study sets` : undefined} />
        <Stat label="Cards mastered" value={`${mastered} of ${cards}`} />
        <Stat label="Average quiz score" value={data.topics.length ? `${data.stats.averageMastery}%` : '–'} note={data.topics.length ? `across ${plural(data.topics.length, 'topic')}` : 'Take a quiz to see it'} />
      </dl>

      <section className="panel flex flex-col gap-5 p-6">
        <h2 className="text-h3 font-semibold">When you studied</h2>
        <Heatmap counts={data.activity} />
      </section>

      <section className="panel flex flex-col gap-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-h3 font-semibold">Average quiz score over time</h2>
          <Segmented label="Time range" value={range} onChange={setRange} options={[{ value: '30', label: '30 days' }, { value: '90', label: '90 days' }]} />
        </div>
        <MasteryChart points={points} />
      </section>

      {data.topics.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-h2 font-semibold">Topics</h2>
          <ul className="flex flex-col divide-y divide-line rounded-panel border border-line bg-paper">
            {data.topics.map((topic) => {
              const module = moduleFor(topic.topic);
              const due = new Date(topic.next_review) <= new Date();
              return (
                <li key={topic.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-6">
                  <span className="min-w-0 flex-1 truncate font-bold">{topic.topic}</span>
                  <div className="flex items-center gap-3 sm:w-56">
                    <Bar value={topic.mastery_level} label={`${topic.topic}: ${topic.mastery_level}%`} />
                    <span className="w-11 shrink-0 text-right text-small font-bold">{topic.mastery_level}%</span>
                  </div>
                  <span className="text-small text-ink-2 sm:w-36">{due ? 'Due for review now' : `Review ${until(topic.next_review)}`}</span>
                  {module && (
                    <Button href={href(`module/${module.id}/quiz`)} variant={due ? 'primary' : 'secondary'} size="sm">
                      Retake quiz
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {data.missed.length > 0 && (
        <section className="flex flex-col gap-4">
          <div>
            <h2 className="text-h2 font-semibold">Questions you’re working on</h2>
            <p className="text-ink-2">Each comes back in your daily session, further apart each time, until you’ve got it right four times.</p>
          </div>
          <ul className="grid gap-3 md:grid-cols-2">
            {data.missed.map((mistake) => (
              <li key={mistake.id} className="panel flex flex-col gap-2 p-5">
                <span className="text-small text-ink-2">
                  {mistake.topic}, back {until(mistake.due)}
                </span>
                <p className="font-bold">{mistake.question.question}</p>
                <p>
                  Answer: <span className="mark font-bold">{mistake.question.options[mistake.question.correctAnswer]}</span>
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
