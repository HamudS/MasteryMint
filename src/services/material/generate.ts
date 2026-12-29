import { QuizQuestion, StudyPageContent } from '../../types/database';

// Builds a study module from a source text, entirely in the browser.
// Every fact shown to the learner is a sentence from the source.

export interface SourceText {
  title: string;
  text: string;
  label: string;
  url?: string;
}

export type StudyMaterial = Pick<
  StudyPageContent,
  'title' | 'source' | 'summary' | 'diagrams' | 'flashcards' | 'quiz' | 'audio'
>;

export type Difficulty = 'easy' | 'medium' | 'hard';

export class MaterialError extends Error {}

const STOPWORDS = new Set(
  `a about above across after again against all almost along already also although always am among an and another any are around as at
  away back be became because become becomes been before being below between both but by can cannot could did do does done down due
  during each either else enough especially etc even ever every few for from further get give given gives had has have having he hence
  her here hers him his how however i if in indeed instead into is it its itself just last later least less let like likely made
  mainly make makes many may me might more most mostly much must my near nearly neither never new no nor not now of off often on once
  one only onto or other others our out over own per perhaps quite rather really same second see seen several she should since so some
  sometimes soon still such take taken takes than that the their them then there therefore these they thing things this those though
  three through throughout thus to together too toward towards two under unless until up upon us use used uses using usually various
  very via was we well were what when where whether which while who whom whose why will with within without would yet you your first
  include includes including included called known example examples form forms number numbers large small different common important
  main major minor early late modern part parts way ways kind kinds type types time times year years day days people term terms name
  names high low long short good better best great four five six seven eight nine ten million billion percent century centuries result
  results following based related similar particular general certain specific single whole entire end start use-case fact facts word
  words case cases able need needs start began begin begins period area areas process set level levels addition order variety amount
  amounts range group groups world today lot lack role
  january february march april june july august september october november december north south east west northern southern eastern
  western central third fourth fifth higher lower greater lesser larger smaller fewer increase decrease increased decreased estimated
  approximately total average majority minority addition total numerous sense order basis effect effects means meaning point points
  mr mrs dr ii iii iv et ii`.split(/\s+/)
);

const DETERMINERS = new Set(
  `the a an of into from by with for between each this these its their in as and or on through called most many some other such both
  no any every between within during against`.split(/\s+/)
);

const SKIP_SECTIONS =
  /^(see also|references|notes|footnotes|citations|sources|further reading|external links|bibliography|gallery|works cited|etymology|explanatory notes|general sources|cited sources|pronunciation)$/i;

const CONTEXT_DEPENDENT =
  /^(this|these|those|that|it|its|they|their|he|she|his|her|we|our|here|there|such|but|and|or|so|thus|hence|therefore|however|moreover|furthermore|also|then|instead|nevertheless|meanwhile|similarly|likewise|conversely|both|another|other|others|some of these|for example|for instance|in addition|as a result|in contrast|in this|at this|on the other hand|because of this|the former|the latter|if so|as such|by this|after this|during this)\b/i;

const ABBREVIATION = /(?:\b(?:e\.g|i\.e|Dr|Mr|Mrs|Ms|Prof|St|vs|c|ca|cf|Fig|No|approx|Jr|Sr|Inc|Ltd|Co|al|Gen|Col|Lt|Rev|Mt|vol|pp?)|\b[A-Z])\.$/;

// These only count as part of a term inside a name, as in “New York”.
const PLACE_WORD = /^(New|North|South|East|West|Great|First|Second|Third|Central)$/;
const PERSON =
  /\b(who|inventor|engineer|scientist|physicist|chemist|mathematician|philosopher|politician|statesman|writer|author|poet|novelist|composer|musician|singer|artist|painter|actor|actress|king|queen|emperor|empress|general|economist|astronomer|biologist|physician|theologian|activist|explorer|businessman|businesswoman|player|president|minister|monk|prophet|scholar)\b/i;

interface Section {
  heading: string;
  sentences: string[];
}

interface Term {
  text: string;
  key: string;
  score: number;
  count: number;
}

const words = (text: string): string[] => text.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}'’-]*/gu) ?? [];

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const termPattern = (term: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}-])${escapeRegex(term)}(?:s|es)?(?![\\p{L}\\p{N}])`, 'giu');

const hash = (text: string): number => {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 16777619);
  return value >>> 0;
};

/** Shuffle that always gives the same order for the same seed. */
const shuffle = <T>(items: T[], seed: string): T[] =>
  items
    .map((item, index) => ({ item, rank: hash(`${seed}|${index}`) }))
    .sort((a, b) => a.rank - b.rank)
    .map(({ item }) => item);

const clean = (text: string): string =>
  text
    .replace(/\r/g, '')
    .replace(/\u00ad/g, '')
    .replace(/(\p{Ll})-\n(\p{Ll})/gu, '$1$2')
    .split('\n')
    .filter((line) => !/\\displaystyle|\{\\/.test(line))
    .join('\n')
    .replace(/\[\s*(?:\d+|citation needed|note \d+)\s*\]/gi, '')
    .replace(/\s*\((?:[^()]*(?:ⓘ|listen|pronounced|IPA|\/|;|[^\p{ASCII}–—’°₀-₉⁰-⁹])[^()]*|\s*)\)/giu, '')
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/ +([,.;:])/g, '$1');

export const splitSentences = (text: string): string[] => {
  const flat = text.replace(/\s*\n\s*/g, ' ').trim();
  if (!flat) return [];
  const pieces = flat.split(/(?<=[.!?።؟]["”’)]?)\s+(?=["“'(]?[\p{Lu}\p{Lo}\p{N}])/u);
  const sentences: string[] = [];
  for (const piece of pieces) {
    const previous = sentences[sentences.length - 1];
    if (previous && ABBREVIATION.test(previous)) sentences[sentences.length - 1] = `${previous} ${piece}`;
    else sentences.push(piece);
  }
  return sentences.map((sentence) => sentence.trim());
};

const isUsable = (sentence: string): boolean =>
  sentence.length >= 40 &&
  sentence.length <= 280 &&
  /[.!?።؟]["”’)]?$/.test(sentence) &&
  /^["“']?[\p{Lu}\p{Lo}\p{N}]/u.test(sentence) &&
  !/[{}\\|]|https?:|\.{3}/.test(sentence) &&
  (sentence.match(/\(/g)?.length ?? 0) === (sentence.match(/\)/g)?.length ?? 0) &&
  words(sentence).length >= 7;

const standsAlone = (sentence: string): boolean => !CONTEXT_DEPENDENT.test(sentence);

const readSections = (text: string): Section[] => {
  const sections: Section[] = [{ heading: '', sentences: [] }];
  let buffer: string[] = [];
  let skipping = false;
  const flush = () => {
    if (!skipping) {
      buffer
        .join('\n')
        .split(/\n\s*\n|\n(?=\s*(?:[-•*]|\d+[.)])\s)/)
        .forEach((block) => sections[sections.length - 1].sentences.push(...splitSentences(block).filter(isUsable)));
    }
    buffer = [];
  };
  for (const line of clean(text).split('\n')) {
    const heading = line.match(/^\s*(={2,4}|#{1,3})\s*(.+?)\s*=*\s*$/);
    if (!heading) {
      buffer.push(line);
      continue;
    }
    flush();
    if (heading[1] === '==' || heading[1].startsWith('#')) {
      skipping = SKIP_SECTIONS.test(heading[2]);
      if (!skipping) sections.push({ heading: heading[2], sentences: [] });
    }
  }
  flush();
  return sections.filter((section) => section.sentences.length > 0);
};

/** Finds noun-like words and phrases that the text keeps coming back to. */
export const findTerms = (sentences: string[]): Term[] => {
  const seen = new Map<string, { count: number; ends: number; starts: number; forms: Map<string, number>; size: number }>();
  for (const sentence of sentences) {
    for (const chunk of sentence.split(/[,;:()"“”.!?—–/]|\s-\s/)) {
      const tokens = words(chunk);
      for (let start = 0; start < tokens.length; start++) {
        for (let size = 1; size <= 3 && start + size <= tokens.length; size++) {
          const phrase = tokens.slice(start, start + size);
          const inName = (index: number) => PLACE_WORD.test(phrase[index]) && /^\p{Lu}/u.test(tokens[start + index + 1] ?? '');
          if (phrase.some((word, index) => (STOPWORDS.has(word.toLowerCase()) && !inName(index)) || /^\d/.test(word) || word.length < 2)) break;
          const before = tokens[start - 1]?.toLowerCase();
          const after = tokens[start + size]?.toLowerCase();
          const text = phrase.join(' ').replace(/['’]s$/, '');
          const key = text.toLowerCase();
          const entry = seen.get(key) ?? { count: 0, ends: 0, starts: 0, forms: new Map(), size };
          entry.count += 1;
          if (!after || STOPWORDS.has(after)) entry.ends += 1;
          if (before ? DETERMINERS.has(before) : start > 0) entry.starts += 1;
          const form = start === 0 && !/\p{Lu}.*\p{Lu}/u.test(text) ? '' : text;
          if (form) entry.forms.set(form, (entry.forms.get(form) ?? 0) + 1);
          seen.set(key, entry);
        }
      }
    }
  }

  const terms: Term[] = [];
  for (const [key, entry] of seen) {
    const form = [...entry.forms].sort((a, b) => b[1] - a[1])[0]?.[0] ?? key;
    const proper = /^\p{Lu}/u.test(form);
    if (entry.count < 2 && !(proper && entry.size > 1)) continue;
    if (entry.size === 1 && (key.length < 4 || /(ed|ly|ing)$/.test(key))) continue;
    if (/ed$/.test(key)) continue;
    if (/(ly|ed)$/.test(key.split(' ')[0]) && entry.count < 3) continue;
    if (PLACE_WORD.test(form)) continue;
    if (proper && entry.size === 1 && entry.ends / entry.count < 0.4) continue;
    if (!proper && (entry.ends / entry.count < 0.4 || entry.starts / entry.count < 0.3)) continue;
    const weight = [1, 1.9, 2.3][entry.size - 1] * (proper ? 1.2 : 1);
    terms.push({ text: form, key, count: entry.count, score: entry.count * weight });
  }
  terms.sort((a, b) => b.score - a.score);

  // Keep "carbon dioxide" and drop "dioxide" when they are mostly the same mentions.
  // Also keep only one of "plant" and "plants".
  const kept: Term[] = [];
  const singular = (key: string) => key.replace(/ies$/, 'y').replace(/s$/, '');
  for (const term of terms) {
    const partOfLonger = terms.some(
      (other) => other !== term && other.key.length > term.key.length && ` ${other.key} `.includes(` ${term.key} `) && other.count >= term.count * 0.6
    );
    if (partOfLonger || kept.some((other) => singular(other.key) === singular(term.key))) continue;
    kept.push(term);
  }
  return kept;
};

const mentions = (sentence: string, term: string) => termPattern(term).test(sentence);
const overlaps = (a: string, b: string) => {
  const inB = new Set(words(b.toLowerCase()));
  return words(a.toLowerCase()).some((word) => inB.has(word));
};
const blank = (sentence: string, term: string) => sentence.replace(termPattern(term), '_____');
const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

interface Definition {
  term: string;
  article: string;
  plural: boolean;
  meaning: string;
  sentence: string;
}

const readDefinition = (sentence: string): Definition | null => {
  const match = sentence.match(/^(?:In [^,]{3,40},\s+)?(?:(the|an?)\s+)?(.{3,50}?)(?:,[^,]{3,60},)?\s+(is|are|was|were|refers to|means)\s+((?:a|an|the|any|one of|when|how)\s.{15,})$/iu);
  if (!match) return null;
  const [, article = '', term, verb, meaning] = match;
  const parts = words(term);
  if (/^(inside|outside|normally|\p{L}+ly|when|if|as|since|while|although)$/iu.test(parts[0] ?? '')) return null;
  if (parts.length === 0 || parts.length > 5 || /[,:;()"“]/.test(term)) return null;
  if (parts.some((word, i) => STOPWORDS.has(word.toLowerCase()) && (i === 0 || i === parts.length - 1 || !/^(of|and|in|for|the)$/i.test(word)))) return null;
  return { term, article: article.toLowerCase(), plural: /^(are|were)$/.test(verb), meaning: meaning.replace(/[.።]$/, ''), sentence };
};

const pickDistractors = (answer: string, avoid: string, pool: string[], seed: string): string[] => {
  const shape = (text: string) => `${/^\p{Lu}/u.test(text)}`;
  const size = words(answer).length;
  const plural = /s$/.test(answer);
  return shuffle([...new Set(pool)], seed)
    .filter((term) => !overlaps(term, answer) && !mentions(avoid, term))
    .map((term) => ({
      term,
      cost: (shape(term) === shape(answer) ? 0 : 4) + Math.abs(words(term).length - size) + (/s$/.test(term) === plural ? 0 : 1),
    }))
    .sort((a, b) => a.cost - b.cost)
    .slice(0, 3)
    .map(({ term }) => term);
};

const makeQuestion = (question: string, answer: string, wrong: string[], index: number): QuizQuestion => {
  const options = shuffle([answer, ...wrong], question).map(capitalise);
  return { id: `q${index + 1}`, question, options, correctAnswer: options.indexOf(capitalise(answer)) };
};

export const buildQuiz = (source: SourceText, count = 8, difficulty: Difficulty = 'medium'): QuizQuestion[] => {
  const sentences = readSections(source.text).flatMap((section) => section.sentences);
  const alone = sentences.filter(standsAlone);
  const terms = findTerms(sentences);
  const pool = terms.map((term) => term.text).slice(0, 60);
  // Easy asks about the most repeated terms, hard about the ones mentioned least.
  const ordered = difficulty === 'hard' ? [...terms.slice(0, 60)].reverse() : terms.slice(0, 60);
  const questions: QuizQuestion[] = [];
  const usedSentences = new Set<string>();
  const usedAnswers = new Set<string>();
  const add = (question: string, answer: string, wrong: string[], sentence: string) => {
    if (questions.length >= count || wrong.length < 3 || new Set([answer, ...wrong].map((o) => o.toLowerCase())).size < 4) return;
    if (usedSentences.has(sentence) || usedAnswers.has(answer.toLowerCase())) return;
    usedSentences.add(sentence);
    usedAnswers.add(answer.toLowerCase());
    questions.push(makeQuestion(question, answer, wrong, questions.length));
  };

  if (difficulty !== 'hard') {
    alone
      .map(readDefinition)
      .filter((item): item is Definition => item !== null && !overlaps(item.term, item.meaning) && !overlaps(item.term, source.title))
      .slice(0, Math.ceil(count / 3))
      .forEach((item) => add(`What is described here? “${capitalise(item.meaning)}.”`, item.term, pickDistractors(item.term, item.meaning, pool, item.term), item.sentence));
  }

  const years = [...new Set(sentences.join(' ').match(/\b(?:1[0-9]{3}|20[0-2][0-9])\b/g) ?? [])];
  let yearQuestions = 0;
  for (const sentence of alone) {
    if (yearQuestions >= Math.floor(count / 4)) break;
    const found = sentence.match(/\bin (1[0-9]{3}|20[0-2][0-9])\b(?!\s*[–-])/);
    if (!found || (sentence.match(/\b\d{4}\b/g) ?? []).length > 1) continue;
    const year = Number(found[1]);
    const near = [...years.map(Number), year - 12, year + 9, year - 27, year + 21, year - 5]
      .filter((other) => other !== year && other <= new Date().getFullYear())
      .sort((a, b) => Math.abs(a - year) - Math.abs(b - year));
    const before = questions.length;
    add(`Which year completes this? “${sentence.replace(found[1], '_____')}”`, found[1], [...new Set(near)].slice(0, 3).map(String), sentence);
    if (questions.length > before) yearQuestions += 1;
  }

  for (const term of ordered) {
    if (questions.length >= count) break;
    if (overlaps(term.text, source.title)) continue;
    const sentence = alone.find((item) => !usedSentences.has(item) && item.length <= 220 && mentions(item, term.text));
    if (!sentence) continue;
    add(`Which word or phrase completes this? “${blank(sentence, term.text)}”`, term.text, pickDistractors(term.text, sentence, pool, term.text), sentence);
  }
  return questions;
};

const label = (text: string): string => {
  const plain = text.replace(/[^\p{L}\p{N}\p{M} '’-]/gu, ' ').replace(/\s+/g, ' ').trim();
  return plain.length > 34 ? `${plain.slice(0, 32).trimEnd()}…` : plain;
};

export const speechSeconds = (text: string): number => Math.max(1, Math.round((words(text).length / 155) * 60));

export const buildMaterial = (source: SourceText): StudyMaterial => {
  const sections = readSections(source.text);
  const sentences = sections.flatMap((section) => section.sentences);
  if (sentences.length < 4) {
    throw new MaterialError('There isn’t enough readable text here to study. Try a longer document or another topic.');
  }
  const alone = sentences.filter(standsAlone);
  const terms = findTerms(sentences);
  const topTerms = terms.slice(0, 40);
  const scoreOf = (sentence: string) =>
    topTerms.reduce((sum, term) => sum + (mentions(sentence, term.text) ? Math.sqrt(term.score) : 0), 0) / Math.sqrt(words(sentence).length) +
    (readDefinition(sentence) ? 1 : 0);

  // Summary: the opening of the source, then its strongest later sentence.
  const opening = sections[0].sentences.slice(0, 3);
  const rest = alone.filter((sentence) => !opening.includes(sentence));
  const strongest = [...rest].sort((a, b) => scoreOf(b) - scoreOf(a));
  const summary = sections[0].sentences.length >= 3 ? opening : [...opening, ...strongest.slice(0, 3 - opening.length)];

  // Key points: one per section when the source has sections, otherwise one per term.
  const used = new Set(summary);
  const titled = sections.filter((section) => section.heading && section.sentences.some(standsAlone));
  const keyPoints: Array<{ title: string; description: string; context: string }> = [];
  const addPoint = (title: string, candidates: string[]) => {
    const best = candidates.filter((s) => standsAlone(s) && !used.has(s)).sort((a, b) => scoreOf(b) - scoreOf(a))[0];
    if (!best || keyPoints.length >= 6) return;
    used.add(best);
    keyPoints.push({ title, description: best, context: candidates.join(' ') });
  };
  if (titled.length >= 3) {
    titled.forEach((section) => addPoint(section.heading, section.sentences));
  } else {
    topTerms
      .filter((term) => !overlaps(term.text, source.title))
      .forEach((term) => addPoint(capitalise(term.text), sentences.filter((sentence) => mentions(sentence, term.text))));
  }

  const definitions = alone.map(readDefinition).filter((item): item is Definition => item !== null);
  const flashcards: StudyMaterial['flashcards'] = [];
  const onCards = new Set<string>();
  for (const item of definitions) {
    if (flashcards.length >= 5) break;
    const key = item.term.toLowerCase();
    if (onCards.has(key) || (key !== source.title.toLowerCase() && overlaps(key, source.title) && words(key).length === 1)) continue;
    onCards.add(key);
    onCards.add(item.sentence);
    const lower = item.term.charAt(0).toLowerCase() + item.term.slice(1);
    const name = sentences.some((sentence) => sentence.includes(` ${lower}`)) ? lower : item.term;
    const ask = !item.article && PERSON.test(item.meaning) ? 'Who' : 'What';
    const verb = item.sentence.match(/\s(is|are|was|were)\s/)?.[1] ?? 'is';
    flashcards.push({ front: `${ask} ${item.plural && verb === 'is' ? 'are' : verb} ${item.article ? `${item.article} ` : ''}${name}?`, back: item.sentence });
  }
  for (const term of topTerms) {
    if (flashcards.length >= 10) break;
    if (overlaps(term.text, source.title) || onCards.has(term.key)) continue;
    const sentence = alone.find((item) => !onCards.has(item) && item.length <= 200 && mentions(item, term.text));
    if (!sentence) continue;
    onCards.add(sentence);
    flashcards.push({ front: `Fill the gap: ${blank(sentence, term.text)}`, back: capitalise(term.text) });
  }

  const root = label(source.title);
  const shown = new Set(keyPoints.map((point) => point.title.toLowerCase()));
  const mindMap = ['graph LR', `  R["${root}"]`];
  const linearFlow = ['graph TD'];
  keyPoints.forEach((point, index) => {
    mindMap.push(`  R --> P${index}["${label(point.title)}"]`);
    topTerms
      .filter((term) => !shown.has(term.key) && !overlaps(term.text, point.title) && !overlaps(term.text, source.title) && mentions(point.context, term.text))
      .slice(0, 2)
      .forEach((term, child) => {
        shown.add(term.key);
        mindMap.push(`  P${index} --> P${index}T${child}["${label(capitalise(term.text))}"]`);
      });
    linearFlow.push(index === 0 ? `  S["${root}"] --> F0["${label(point.title)}"]` : `  F${index - 1} --> F${index}["${label(point.title)}"]`);
  });

  const transcript = [
    `This is a short lesson about ${source.title}.`,
    summary.join(' '),
    ...keyPoints.map((point) => `${/[.!?]$/.test(point.title) ? point.title : `${point.title}.`} ${point.description}`),
    'That is the end of the lesson. Try the flashcards and the quiz while it is still fresh.',
  ].join('\n\n');

  return {
    title: source.title,
    source: { label: source.label, ...(source.url ? { url: source.url } : {}) },
    summary: {
      simpleExplanation: summary.join(' '),
      keyPoints: keyPoints.map(({ title, description }) => ({ title, description })),
    },
    diagrams: { mindMap: mindMap.join('\n'), linearFlow: keyPoints.length ? linearFlow.join('\n') : `graph TD\n  S["${root}"]` },
    flashcards,
    quiz: { questions: buildQuiz(source) },
    audio: { transcript, duration: speechSeconds(transcript) },
  };
};
