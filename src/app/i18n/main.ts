import i18next from 'i18next';

import { de } from './de.js';
import { en } from './en.js';
import { universal } from './universal.js';

export const languages = ['en', 'de'] as const;

export type Language = (typeof languages)[number];

const texts = {
  de: { ...universal, ...de },
  en: { ...universal, ...en },
};

type Texts = (typeof texts)['en'];

// makes `t` know all texts, and which values have to be given to them
declare module 'i18next' {
  interface CustomTypeOptions {
    enableSelector: true;
    resources: { translation: Texts };
  }
}

/** The texts which can be shown as they are, without any values. */
export type TextKey = {
  [K in keyof Texts]: Texts[K] extends `${string}{{${string}` ? never : K;
}[keyof Texts];

export const isLanguage = (input: string): input is Language =>
  languages.includes(input as Language);

export const isTextKey = (input: string): input is TextKey =>
  Object.hasOwn(texts.en, input);

i18next.init({
  fallbackLng: 'en',
  // all texts are at hand, so there is nothing to wait for
  initAsync: false,
  // done by Preact
  interpolation: { escapeValue: false },
  resources: {
    de: { translation: texts.de },
    en: { translation: texts.en },
  },
});
