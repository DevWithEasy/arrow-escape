import { useCallback, useEffect, useRef } from 'react';

// All timeouts belong to one run. Invalidating a run prevents stale level,
// toast and animation callbacks from affecting a newly started level.
export function useRunTimers() {
  const toastTimer = useRef(null);
  const hintTimer = useRef(null);
  const runRef = useRef(0);
  const timersRef = useRef(new Set());

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) clearTimeout(id);
    timersRef.current.clear();
    toastTimer.current = null;
    hintTimer.current = null;
  }, []);

  const cancelTimer = useCallback((id) => {
    if (id == null) return;
    clearTimeout(id);
    timersRef.current.delete(id);
  }, []);

  const schedule = useCallback((fn, ms) => {
    const run = runRef.current;
    const id = setTimeout(() => {
      timersRef.current.delete(id);
      if (run === runRef.current) fn();
    }, ms);
    timersRef.current.add(id);
    return id;
  }, []);

  const invalidateRun = useCallback(() => {
    runRef.current += 1;
  }, []);

  useEffect(() => () => {
    runRef.current += 1;
    clearTimers();
  }, [clearTimers]);

  return { clearTimers, cancelTimer, schedule, invalidateRun, toastTimer, hintTimer };
}
