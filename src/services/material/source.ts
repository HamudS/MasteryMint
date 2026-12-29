import { MaterialError, SourceText, splitSentences } from './generate';

const API = 'https://en.wikipedia.org/w/api.php';
const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MAX_CHARACTERS = 200_000;
const MAX_PDF_PAGES = 200;

/** "Can you explain how photosynthesis works?" becomes "photosynthesis". */
export const cleanTopic = (query: string): string =>
  query
    .trim()
    .replace(/[?.!]+$/, '')
    .replace(/^(?:please\s+)?(?:(?:can|could) you\s+)?(?:please\s+)?(?:explain|describe|define|summari[sz]e|teach me(?: about)?|tell me about|help me (?:learn|understand|study)(?: about)?|i want to (?:learn|study|understand)(?: about)?|learn about|introduction to|what(?:'s| is| are| was| were)|who (?:is|was|were)|how (?:do|does|did))\s+/i, '')
    .replace(/^(?:how|what)\s+(?:do|does|did|is|are)\s+/i, '')
    .replace(/^how\s+(?=.+\sworks?$)/i, '')
    .replace(/^(?:the concept of|the|a|an)\s+/i, '')
    .replace(/\s+(?:works?|mean|means)$/i, '')
    .trim();

/** Long pasted text is studied as it is instead of being searched for. */
export const looksLikeNotes = (text: string): boolean => text.length > 400 && splitSentences(text).length >= 4;

interface WikiPage {
  pageid: number;
  index?: number;
  title: string;
  extract?: string;
  fullurl?: string;
  pageprops?: { disambiguation?: string };
}

const askWikipedia = async (params: Record<string, string>): Promise<WikiPage[]> => {
  const query = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', origin: '*', redirects: '1', ...params });
  let response: Response;
  try {
    response = await fetch(`${API}?${query}`, { signal: AbortSignal.timeout(20_000) });
  } catch {
    throw new MaterialError('Couldn’t reach Wikipedia. Check your connection and try again, or paste your own notes.');
  }
  if (!response.ok) throw new MaterialError('Wikipedia is busy right now. Wait a moment and try again.');
  const body = await response.json();
  return body.query?.pages ?? [];
};

export const topicSource = async (query: string): Promise<SourceText> => {
  const topic = cleanTopic(query) || query.trim();
  const found = await askWikipedia({
    generator: 'search',
    gsrsearch: topic.slice(0, 290),
    gsrlimit: '6',
    prop: 'pageprops',
    ppprop: 'disambiguation',
  });
  const pages = found
    .filter((page) => page.pageprops?.disambiguation === undefined && !/^(List|Outline|Index|Timeline) of /.test(page.title))
    .sort((a, b) => (a.index ?? 99) - (b.index ?? 99));
  const best = pages.find((page) => page.title.toLowerCase() === topic.toLowerCase()) ?? pages[0];
  if (!best) throw new MaterialError(`Couldn’t find anything about “${topic}”. Check the spelling or try a broader topic.`);

  const [page] = await askWikipedia({
    pageids: String(best.pageid),
    prop: 'extracts|info',
    inprop: 'url',
    explaintext: '1',
    exsectionformat: 'wiki',
  });
  return {
    title: page?.title ?? best.title,
    text: page?.extract ?? '',
    label: `Wikipedia: ${page?.title ?? best.title}`,
    url: page?.fullurl,
  };
};

const readPdf = async (file: File): Promise<string> => {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const { default: workerUrl } = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const document = await pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
  const pages: string[] = [];
  let length = 0;
  for (let number = 1; number <= Math.min(document.numPages, MAX_PDF_PAGES) && length < MAX_CHARACTERS; number++) {
    const content = await (await document.getPage(number)).getTextContent();
    const text = content.items.map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : '') : '')).join('');
    pages.push(text);
    length += text.length;
  }
  await document.destroy();
  return pages.join('\n');
};

const readDocx = async (file: File): Promise<string> => {
  const { default: mammoth } = await import('mammoth');
  return (await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value;
};

export const fileKind = (name: string): 'PDF' | 'DOCX' | 'TXT' | null => {
  const extension = name.toLowerCase().split('.').pop();
  if (extension === 'pdf') return 'PDF';
  if (extension === 'docx') return 'DOCX';
  if (extension === 'txt' || extension === 'md') return 'TXT';
  return null;
};

export const fileSource = async (file: File): Promise<SourceText> => {
  const kind = fileKind(file.name);
  if (!kind) throw new MaterialError('That file type isn’t supported. Use a PDF, Word (.docx) or text file.');
  if (file.size > MAX_FILE_BYTES) throw new MaterialError('That file is over 20 MB. Try a smaller one.');
  let text: string;
  try {
    text = kind === 'PDF' ? await readPdf(file) : kind === 'DOCX' ? await readDocx(file) : await file.text();
  } catch {
    throw new MaterialError(`Couldn’t open ${file.name}. It may be damaged or protected by a password.`);
  }
  if (text.trim().length < 200) {
    throw new MaterialError(
      kind === 'PDF'
        ? 'This PDF has almost no readable text. It may be a scan, which can’t be read here.'
        : 'This file has almost no text to study.'
    );
  }
  const name = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'My document';
  return {
    title: name.charAt(0).toUpperCase() + name.slice(1),
    text: text.slice(0, MAX_CHARACTERS),
    label: file.name,
  };
};

export const notesSource = (text: string): SourceText => {
  const firstLine = text.trim().split('\n')[0].trim();
  const title = firstLine.length <= 60 && !/[.!?]$/.test(firstLine) ? firstLine : `${firstLine.split(/\s+/).slice(0, 6).join(' ')}…`;
  return { title, text: text.slice(0, MAX_CHARACTERS), label: 'Your notes' };
};
