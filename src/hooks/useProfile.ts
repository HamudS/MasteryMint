import { useCallback, useState } from 'react';
import { readJson, writeJson } from '../lib/localDb';

const KEY = 'mm_profile';

/** The name shown in the greeting. There are no accounts. */
export const useProfile = () => {
  const [name, setName] = useState(() => readJson<{ name: string }>(KEY, { name: '' }).name);
  const saveName = useCallback((next: string) => {
    writeJson(KEY, { name: next.trim() });
    setName(next.trim());
  }, []);
  return { name, saveName };
};
