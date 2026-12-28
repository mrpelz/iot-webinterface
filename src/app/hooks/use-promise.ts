import { useEffect, useState } from 'preact/hooks';

export const usePromise = <T, F = undefined>(
  input: Promise<T> | T,
  fallback = undefined as F,
): T | F => {
  const [state, setState] = useState<T | F>(() => fallback);

  useEffect(() => {
    (async () => {
      setState(await input);
    })();
  }, [input, setState]);

  return state;
};
