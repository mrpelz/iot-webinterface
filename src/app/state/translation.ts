import { computed, effect } from '@preact/signals';
import i18next, { TFunction } from 'i18next';

import { isLanguage, isTextKey, Language } from '../i18n/main.js';
import { flags$ } from '../util/flags.js';
import { getCountry, getLanguage } from '../util/locale.js';
import { camelCaseToWords, capitalize } from '../util/string.js';

const systemCountry = getCountry();

/** As chosen in the settings, otherwise that of the time zone. */
export const country$ = computed(() => flags$.region.value ?? systemCountry);

/** As chosen in the settings, otherwise that of the browser. */
export const language$ = computed<Language>(() => {
  const language = flags$.language.value || getLanguage();

  return isLanguage(language) ? language : 'en';
});

/** For numbers and times: they're written as usual in the country. */
export const locale$ = computed(() =>
  country$.value ? `${language$.value}-${country$.value}` : language$.value,
);

// e.g. for hyphens where a word doesn’t fit
effect(() => {
  document.documentElement.lang = language$.value;
});

const t$ = computed(() => i18next.getFixedT(language$.value));

/**
 * A text in the current language, e.g. `t(($) => $.off)`. It is read from a
 * signal: components and computed signals follow when the language changes.
 */
export const t = ((...args: Parameters<TFunction>) =>
  t$.value(...args)) as TFunction;

/**
 * What the backend calls `livingRoom` is only known once it's running, so there
 * may be no text for it. Then it's made of the name itself, “Living Room”.
 */
export const getName = (name: string): string =>
  isTextKey(name)
    ? t(($) => $[name])
    : camelCaseToWords(name)
        .map((word) => capitalize(word))
        .join(' ');

/** What the tracker calls a state, e.g. `half-open`. */
export const getStateName = (state: string): string =>
  getName(
    state.replaceAll(/-./g, (separated) => separated.slice(1).toUpperCase()),
  );

/** What something is good for, if there is a text for it. */
export const getDescription = (key: string): string | undefined => {
  const description = `${key}Description`;

  return isTextKey(description) ? t(($) => $[description]) : undefined;
};
