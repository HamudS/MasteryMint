import { useEffect, useState } from 'react';

export type Route =
  | { name: 'landing' }
  | { name: 'today' }
  | { name: 'library' }
  | { name: 'new' }
  | { name: 'module'; id: string; step: Step }
  | { name: 'practice' }
  | { name: 'session'; mode: 'daily' | 'deck' | 'quiz'; id?: string }
  | { name: 'progress' }
  | { name: 'settings' };

export const STEPS = ['read', 'map', 'cards', 'quiz'] as const;
export type Step = (typeof STEPS)[number];

export const parse = (hash: string): Route => {
  const [page, id, extra] = hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  switch (page) {
    case 'today':
    case 'library':
    case 'new':
    case 'practice':
    case 'progress':
    case 'settings':
      return { name: page };
    case 'module':
      return id ? { name: 'module', id, step: (STEPS as readonly string[]).includes(extra) ? (extra as Step) : 'read' } : { name: 'library' };
    case 'session':
      if (id === 'deck' || id === 'quiz') return extra ? { name: 'session', mode: id, id: extra } : { name: 'practice' };
      return { name: 'session', mode: 'daily' };
    default:
      return { name: 'landing' };
  }
};

export const href = (path: string): string => `#/${path.replace(/^\//, '')}`;

export const go = (path: string): void => {
  window.location.hash = href(path);
};

export const useRoute = (): Route => {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const update = () => {
      setHash(window.location.hash);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  return parse(hash);
};
