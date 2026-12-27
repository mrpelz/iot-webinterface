import { computed, signal } from '@preact/signals';
import { useEffect } from 'preact/hooks';

import { delayedSignal } from '../util/signal.js';

export const noBackground = Symbol('noBackground');
type NoBackground = typeof noBackground;

const BACKGROUND_PATH = '/assets/';
const BACKGROUND_EXTENSION = '.png';

const camelCase = new RegExp('[A-Z]', 'g');

const initialDelay$ = delayedSignal(signal(true), 1000, true);

const background$_ = signal<string | undefined>(undefined);

const backgroundOverride$ = signal<string | NoBackground | undefined>(
  undefined,
);

export const getBackground = (identifier: string): string => {
  const baseName = encodeURIComponent(
    identifier.replaceAll(camelCase, (letter) => `-${letter.toLowerCase()}`),
  );

  return [BACKGROUND_PATH, baseName, BACKGROUND_EXTENSION].join('');
};

export const background$ = computed(() => {
  if (!initialDelay$.value || backgroundOverride$.value === noBackground) {
    return undefined;
  }

  const identifier = backgroundOverride$.value ?? background$_.value;
  if (!identifier) return undefined;

  return getBackground(identifier);
});

export const setBackground = (background?: string): void => {
  background$_.value = background;
};

export const setBackgroundOverride = (
  override?: string | NoBackground,
): void => {
  backgroundOverride$.value = override;
};

export const useBackgroundOverride: typeof setBackgroundOverride = (
  override,
) => {
  useEffect(() => {
    setBackgroundOverride(override);
  }, [override]);

  useEffect(() => () => setBackgroundOverride(), []);
};
