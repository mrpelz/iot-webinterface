import { computed, effect } from '@preact/signals';

import { flags$ } from '../util/flags.js';
import { mediaQuery$ } from '../util/media-query.js';

export const isPrefersDarkTheme$ = mediaQuery$('(prefers-color-scheme: dark)');
export const isPrefersLightTheme$ = mediaQuery$(
  '(prefers-color-scheme: light)',
);

export const themes = ['light', 'dark'] as const;

export type Theme = (typeof themes)[number];

export const theme$ = computed(() => {
  const flagPreferredTheme = flags$.theme.value as Theme;

  if (themes.includes(flagPreferredTheme)) return flagPreferredTheme;

  if (isPrefersDarkTheme$.value) return 'dark';
  if (isPrefersLightTheme$.value) return 'light';

  return 'light';
});

effect(() => {
  document.documentElement.classList.toggle('dark', theme$.value === 'dark');
});
