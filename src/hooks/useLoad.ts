import { DependencyList, useEffect, useState } from 'react';
import { CHANGE_EVENT } from '../lib/localDb';

/**
 * Runs an async loader and keeps its result. With `live`, it runs again
 * whenever saved data changes, so every page stays current.
 */
export function useLoad<T>(load: () => Promise<T>, deps: DependencyList, live = true): T | undefined {
  const [value, setValue] = useState<T>();
  useEffect(() => {
    let current = true;
    let queued = 0;
    const run = () => {
      load().then((result) => {
        if (current) setValue(() => result);
      });
    };
    const schedule = () => {
      window.clearTimeout(queued);
      queued = window.setTimeout(run, 30);
    };
    setValue(undefined);
    run();
    if (live) window.addEventListener(CHANGE_EVENT, schedule);
    return () => {
      current = false;
      window.clearTimeout(queued);
      window.removeEventListener(CHANGE_EVENT, schedule);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return value;
}
