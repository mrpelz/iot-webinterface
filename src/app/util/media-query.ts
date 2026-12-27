import { ReadonlySignal, signal } from '@preact/signals';

import { readOnly } from './signal.js';

/** Whether a media query applies, e.g. `(width >= 768px)`. */
export const mediaQuery$ = (query: string): ReadonlySignal<boolean> => {
  const mediaQuery = matchMedia(query);

  const matches$ = signal(mediaQuery.matches);

  mediaQuery.addEventListener(
    'change',
    () => (matches$.value = mediaQuery.matches),
  );

  return readOnly(matches$);
};
