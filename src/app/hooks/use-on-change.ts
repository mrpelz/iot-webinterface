import { useEffect, useRef } from 'preact/hooks';

/** Calls back as a value changes, but not for the first one known. */
export const useOnChange = <T>(value: T, onChange: () => void): void => {
  const previousRef = useRef(value);

  useEffect(() => {
    const { current: previous } = previousRef;
    previousRef.current = value;

    if (previous === undefined || previous === value) return;

    onChange();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
};
