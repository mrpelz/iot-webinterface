import { effect, signal } from '@preact/signals';

import { mediaQuery$ } from '../util/media-query.js';
import { readOnly } from '../util/signal.js';
import { isScreensaverActive$ } from './screensaver.js';
import { activeStack$ } from './stacks.js';
import { isVisible$ } from './visibility.js';

export type MenuVisible = boolean | null;

// same as size class `regular` in `useSizeClass()`
const isDesktop$ = mediaQuery$('(width >= 768px)');

const setIsMenuVisible$ = signal<MenuVisible>(isDesktop$.value ? null : false);

export const isMenuVisible$ = readOnly(setIsMenuVisible$);

effect(() => {
  const isDesktop = isDesktop$.value;

  // eslint-disable-next-line no-unused-expressions
  isScreensaverActive$.value;
  // eslint-disable-next-line no-unused-expressions
  isVisible$.value;
  // eslint-disable-next-line no-unused-expressions
  activeStack$.value;

  setIsMenuVisible$.value = isDesktop ? null : false;
});

export const setMenuVisible = (input: boolean): void => {
  const isDesktop = isDesktop$.value;
  if (isDesktop) return;

  setIsMenuVisible$.value = input;
};

// on desktop, the sidebar is a column that stays open until it gets closed
const setIsSidebarOpen$ = signal(true);

export const isSidebarOpen$ = readOnly(setIsSidebarOpen$);

export const setSidebarOpen = (input: boolean): void => {
  setIsSidebarOpen$.value = input;
};
