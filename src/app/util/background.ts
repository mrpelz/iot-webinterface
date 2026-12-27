import { signal } from '@preact/signals';

const BACKGROUND_PATH = '/assets/';
const BACKGROUND_EXTENSION = '.png';

const camelCase = new RegExp('[A-Z]', 'g');

export const getBackground = (identifier: string): string => {
  const baseName = encodeURIComponent(
    identifier.replaceAll(camelCase, (letter) => `-${letter.toLowerCase()}`),
  );

  return [BACKGROUND_PATH, baseName, BACKGROUND_EXTENSION].join('');
};

const loaded$ = signal<ReadonlySet<string>>(new Set());

/** Not every page has a picture, which is only known once it could be loaded. */
export const isLoaded = (src: string): boolean => loaded$.value.has(src);

export const setLoaded = (src: string): void => {
  loaded$.value = new Set([...loaded$.peek(), src]);
};
