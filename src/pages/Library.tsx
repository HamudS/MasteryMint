import { useState } from 'react';
import { BookOpen, Plus, Search } from 'lucide-react';
import { ModuleRow } from '../components/ModuleRow';
import { Button, Empty, inputClass, PageTitle, Segmented, Spinner } from '../components/ui';
import { useLoad } from '../hooks/useLoad';
import { plural } from '../lib/format';
import { href } from '../lib/router';
import { studyModulesService } from '../services/studyModules';

type Filter = 'all' | 'open' | 'done';

export default function Library() {
  const modules = useLoad(() => studyModulesService.getStudyModules(), []);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  if (!modules) return <Spinner />;

  const shown = modules.filter(
    (module) =>
      module.title.toLowerCase().includes(query.trim().toLowerCase()) &&
      (filter === 'all' || (filter === 'done' ? module.status === 'completed' : module.status !== 'completed'))
  );
  const finished = modules.filter((module) => module.status === 'completed').length;

  return (
    <div>
      <PageTitle
        title="Library"
        text={modules.length ? `${plural(modules.length, 'study set')}, ${finished} finished.` : undefined}
        actions={
          <Button href={href('new')} icon={<Plus className="size-5" aria-hidden />}>
            New study set
          </Button>
        }
      />
      {modules.length === 0 ? (
        <Empty
          icon={<BookOpen className="size-6" aria-hidden />}
          title="Your library is empty"
          text="Each study set has a summary, a map, flashcards and a quiz. Make one from a topic, your notes or a document."
          action={<Button href={href('new')}>Make a study set</Button>}
        />
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="relative flex-1">
              <span className="sr-only">Search study sets</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-2" aria-hidden />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by title" className={`${inputClass} pl-9`} />
            </label>
            <Segmented
              label="Show"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All' },
                { value: 'open', label: 'In progress' },
                { value: 'done', label: 'Finished' },
              ]}
            />
          </div>
          <div className="flex flex-col gap-2">
            {shown.map((module) => (
              <ModuleRow key={module.id} module={module} />
            ))}
            {shown.length === 0 && <p className="py-8 text-ink-2">No study sets match. Try another word or filter.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
