import { effect, signal } from '@preact/signals';

import { readOnly } from '../util/signal.js';
import { isVisible$ } from './visibility.js';

const isBrowserFocused$ = signal(isVisible$.peek() && document.hasFocus());

window.addEventListener('focus', () => (isBrowserFocused$.value = true));
// not lost if it's in a frame of the page
window.addEventListener(
  'blur',
  () => (isBrowserFocused$.value = document.hasFocus()),
);

effect(() => {
  const isVisible = isVisible$.value;
  if (isVisible) return;

  isBrowserFocused$.value = false;
});

export const isFocused$ = readOnly(isBrowserFocused$);
