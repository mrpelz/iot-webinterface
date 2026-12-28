import { useEffect, useState } from 'preact/hooks';

/** Whether something is the case, or was until just now. */
export const useHeld = (isTrue: boolean, time: number): boolean => {
  const [isHeld, setHeld] = useState(isTrue);

  useEffect(() => {
    if (isTrue) {
      setHeld(true);
      return undefined;
    }

    const timeout = setTimeout(() => setHeld(false), time);

    return () => clearTimeout(timeout);
  }, [isTrue, time]);

  return isTrue || isHeld;
};
