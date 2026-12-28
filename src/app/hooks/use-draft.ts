import { useCallback, useEffect, useRef, useState } from 'preact/hooks';

// As often as a value is sent while it is dragged: each one is a request to all
// devices concerned. An LED takes longer than that to get there.
const INTERVAL = 250;

// how long to wait for the backend to report the new value
const SETTLE_TIME = 1000;

/**
 * For values set continuously, e.g. by a slider: shows the value being set at
 * once, but sends it less often. The backend has the last word: what it reports
 * is shown again once nothing was changed for a moment.
 */
export const useDraft = <T>(
  value: T,
  onChange: (value: T) => void,
): [T, (value: T) => void] => {
  const [draft, setDraft] = useState<T | undefined>(undefined);

  const lastTimeRef = useRef(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  useEffect(() => {
    if (draft === undefined) return undefined;

    const timeout = setTimeout(() => setDraft(undefined), SETTLE_TIME);

    return () => clearTimeout(timeout);
  }, [draft]);

  const set = useCallback(
    (next: T) => {
      setDraft(next);

      clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(
        () => {
          lastTimeRef.current = Date.now();
          onChange(next);
        },
        Math.max(0, lastTimeRef.current + INTERVAL - Date.now()),
      );
    },
    [onChange],
  );

  return [draft ?? value, set];
};
