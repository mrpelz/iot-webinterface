import { useMemo, useState } from 'preact/hooks';

const isSame = (a: unknown[] | undefined, b: unknown[] | undefined): boolean =>
  a === b ||
  (a !== undefined &&
    b !== undefined &&
    a.length === b.length &&
    a.every((element, index) => element === b[index]));

/** Keeps the same array for as long as its elements are the same. */
export const useArray = <E, T extends E[] | undefined>(value: T): T => {
  const [state, setState] = useState(value);
  if (isSame(state, value)) return state;

  setState(value);
  return value;
};

export const useArrayUnique = <E, T extends E[]>(
  value: T | undefined,
): Exclude<T[number], undefined>[] | undefined => {
  const memoizedArray = useArray(value);

  return useMemo(() => {
    if (!memoizedArray) return undefined;

    return Array.from(new Set(memoizedArray)).filter(Boolean);
  }, [memoizedArray]) as Exclude<T[number], undefined>[] | undefined;
};

export const useArrayExclude = <E, T extends E[]>(
  value: T | undefined,
  exclude: unknown[],
): Exclude<T[number], undefined>[] | undefined => {
  const memoizedArray = useArrayUnique(value);
  const memoizedExclude = useArrayUnique(exclude);

  return useMemo(
    () =>
      memoizedArray?.filter(
        (item) => memoizedExclude && !memoizedExclude.includes(item),
      ),
    [memoizedArray, memoizedExclude],
  ) as Exclude<T[number], undefined>[] | undefined;
};
