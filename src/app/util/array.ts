import { isObject } from '@mrpelz/misc-utils/oop';

/** Each object once, by its `$id`. */
export const uniqueById = <T extends object>(input: T[]): T[] => {
  const result = new Map<string, T>();

  for (const item of input) {
    if (!isObject(item) || !('$id' in item)) continue;

    const id = item.$id as string;
    if (!result.has(id)) result.set(id, item);
  }

  return Array.from(result.values());
};
