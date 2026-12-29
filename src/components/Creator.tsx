import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, FileText, LoaderCircle, Paperclip, X } from 'lucide-react';
import { go } from '../lib/router';
import { createModule, MaterialError, Stage } from '../services/material';
import { fileKind } from '../services/material/source';
import { Button } from './ui';
import { cx } from '../lib/cx';

const EXAMPLES = ['Black holes', 'French Revolution', 'Human heart', 'Machine learning'];

const STAGE_TEXT: Record<Stage, (subject: string) => string> = {
  find: (subject) => `Finding “${subject}” on Wikipedia`,
  read: (subject) => `Reading ${subject}`,
  build: () => 'Writing the summary, map, cards and quiz',
};

export const Creator: React.FC<{ large?: boolean; autoFocus?: boolean }> = ({ large, autoFocus }) => {
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [stages, setStages] = useState<Stage[]>([]);
  const [subject, setSubject] = useState('');
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const working = stages.length > 0;
  const ready = !working && (file !== null || text.trim().length > 0);

  useEffect(() => {
    const element = area.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, 220)}px`;
  }, [text]);

  const start = async (input: string, source: File | null) => {
    setError('');
    setSubject(source ? source.name : input.length > 60 ? 'your notes' : input.trim());
    try {
      const module = await createModule(input.trim(), source, (stage) => setStages((list) => [...list, stage]));
      await new Promise((resolve) => setTimeout(resolve, 450));
      go(`module/${module.id}`);
    } catch (err) {
      if (!(err instanceof MaterialError)) console.error(err);
      setError(err instanceof MaterialError ? err.message : 'Something went wrong while making the study set. Try again.');
      setStages([]);
    }
  };

  const choose = (chosen: File | null | undefined) => {
    if (!chosen) return;
    if (!fileKind(chosen.name)) {
      setError('Use a PDF, Word (.docx) or text file.');
      return;
    }
    setError('');
    setFile(chosen);
  };

  if (working) {
    return (
      <div className={cx('panel flex flex-col gap-4 px-5 py-6 shadow-card sm:px-7', large && 'sm:py-8')} role="status" aria-live="polite">
        <p className="font-display text-h3 font-semibold">Making your study set</p>
        <ol className="flex flex-col gap-3">
          {stages.map((stage, index) => {
            const done = index < stages.length - 1;
            return (
              <li key={stage} className="flex items-center gap-3">
                <span className={cx('grid size-7 place-items-center rounded-full', done ? 'bg-mark text-ink' : 'bg-ink/[0.07] text-ink-2')}>
                  {done ? <Check className="size-4" aria-hidden /> : <LoaderCircle className="size-4 animate-spin" aria-hidden />}
                </span>
                <span className={done ? 'text-ink-2' : 'font-bold'}>{STAGE_TEXT[stage](subject)}</span>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (ready) start(text, file);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          choose(event.dataTransfer.files?.[0]);
        }}
        className={cx(
          'flex flex-col gap-3 rounded-panel border bg-paper p-3 shadow-card transition-colors focus-within:border-ink',
          dragging ? 'border-mint-ink bg-mark/15' : 'border-line',
          large && 'sm:p-4'
        )}
      >
        {file ? (
          <div className="flex items-center gap-3 rounded-control bg-desk px-3 py-2.5">
            <FileText className="size-5 shrink-0 text-ink-2" aria-hidden />
            <span className="min-w-0 flex-1 truncate font-bold">{file.name}</span>
            <button type="button" onClick={() => setFile(null)} aria-label={`Remove ${file.name}`} className="grid size-8 place-items-center rounded-control text-ink-2 hover:bg-ink/[0.06] hover:text-ink">
              <X className="size-4" aria-hidden />
            </button>
          </div>
        ) : (
          <textarea
            ref={area}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                if (ready) start(text, file);
              }
            }}
            rows={1}
            autoFocus={autoFocus}
            aria-label="A topic, or your notes"
            placeholder="Type a topic, or paste your notes"
            className={cx('min-h-12 w-full resize-none bg-transparent px-2 py-2 placeholder:text-ink-2/70 focus:outline-none focus-visible:outline-none', large ? 'text-lead' : 'text-body')}
          />
        )}
        <div className="flex items-center justify-between gap-2">
          <Button variant="quiet" size="sm" icon={<Paperclip className="size-4" aria-hidden />} onClick={() => picker.current?.click()}>
            <span className="sm:hidden">{file ? 'Change file' : 'Add a file'}</span>
            <span className="hidden sm:inline">{file ? 'Choose another file' : 'Add a PDF or Word file'}</span>
          </Button>
          <Button type="submit" variant="primary" disabled={!ready} iconRight={<ArrowRight className="size-[1.1em]" aria-hidden />} size={large ? 'md' : 'sm'}>
            Make study set
          </Button>
        </div>
        <input ref={picker} type="file" accept=".pdf,.docx,.txt,.md" className="hidden" onChange={(event) => {
          choose(event.target.files?.[0]);
          event.target.value = '';
        }} />
      </form>

      {error && (
        <p className="border-l-[3px] border-margin pl-4 text-margin" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-small text-ink-2">Try</span>
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => start(example, null)}
            className="rounded-full border border-line bg-paper px-3 py-1.5 text-small font-bold hover:border-ink/40"
          >
            {example}
          </button>
        ))}
      </div>
    </div>
  );
};
