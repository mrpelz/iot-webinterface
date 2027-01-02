import { computed, signal } from '@preact/signals';

const inhibitions$ = signal(0);

export const isInhibited$ = computed(() => inhibitions$.value > 0);

/**
 * Keeps the screensaver away, and all else that happens once nobody has touched
 * anything for a while, until what is returned gets called.
 */
export const inhibitScreensaver = (): (() => void) => {
  inhibitions$.value += 1;

  return () => {
    inhibitions$.value -= 1;
  };
};
