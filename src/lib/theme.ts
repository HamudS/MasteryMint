import { useEffect, useState } from 'react';
import { readJson, writeJson } from './localDb';

export type Theme = 'system' | 'light' | 'dark';
const KEY = 'mm_theme';
const query = () => window.matchMedia('(prefers-color-scheme: dark)');

export const applyTheme = (theme: Theme = readJson<Theme>(KEY, 'system')): void => {
  const dark = theme === 'dark' || (theme === 'system' && query().matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
};

export const useTheme = () => {
  const [theme, setThemeState] = useState<Theme>(() => readJson<Theme>(KEY, 'system'));
  useEffect(() => {
    applyTheme(theme);
    if (theme !== 'system') return;
    const media = query();
    const follow = () => applyTheme('system');
    media.addEventListener('change', follow);
    return () => media.removeEventListener('change', follow);
  }, [theme]);
  const setTheme = (next: Theme) => {
    writeJson(KEY, next);
    setThemeState(next);
  };
  return { theme, setTheme };
};
