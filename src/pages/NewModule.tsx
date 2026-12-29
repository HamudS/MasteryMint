import { Creator } from '../components/Creator';

const KINDS = [
  { title: 'A topic', text: 'Type a subject like “Ottoman Empire” or a question like “How do vaccines work?”. MasteryMint reads the Wikipedia article about it.' },
  { title: 'Your notes', text: 'Paste a few paragraphs from class or a book. Longer notes give better cards.' },
  { title: 'A document', text: 'Add a PDF, Word or text file up to 20 MB. Scanned pages can’t be read, because they hold pictures of text.' },
];

export default function NewModule() {
  return (
    <div className="flex max-w-3xl flex-col gap-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-h1 font-semibold">New study set</h1>
        <p className="text-lead text-ink-2">You’ll get a summary, a map of the ideas, flashcards and a quiz.</p>
      </div>
      <Creator large autoFocus />
      <dl className="grid gap-6 border-t border-line pt-8 sm:grid-cols-3">
        {KINDS.map((kind) => (
          <div key={kind.title} className="flex flex-col gap-1.5">
            <dt className="font-display text-h3 font-semibold">{kind.title}</dt>
            <dd className="text-small text-ink-2">{kind.text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
