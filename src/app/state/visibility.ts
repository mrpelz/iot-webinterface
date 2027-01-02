import { computed, effect, signal } from '@preact/signals';

import { flags$ } from '../util/flags.js';
import { readOnly } from '../util/signal.js';
import { isInhibited$ } from './inhibition.js';

const getBrowserVisibility = () => document.visibilityState === 'visible';

const setIsBrowserVisible$ = signal(getBrowserVisibility());
document.addEventListener(
  'visibilitychange',
  () => (setIsBrowserVisible$.value = getBrowserVisibility()),
);

/** Whether the app can be seen, also if nobody seems to be there. */
export const isBrowserVisible$ = readOnly(setIsBrowserVisible$);

// what someone does, all of it restarts the timeout
const EVENTS = [
  'keydown',
  'pointercancel',
  'pointerdown',
  'pointermove',
  'pointerup',
  'wheel',
];

const setIsInteracting$ = signal(true);

effect(() => {
  // afterwards, it starts from zero
  const inactivityTimeout = isInhibited$.value
    ? null
    : flags$.inactivityTimeout.value;

  const listenerAbort = new AbortController();

  let timeout: ReturnType<typeof setTimeout> | null = null;
  const abortTimeout = () => {
    if (timeout) clearTimeout(timeout);
    timeout = null;
  };

  if (inactivityTimeout) {
    const onInteraction = () => {
      abortTimeout();
      setIsInteracting$.value = true;

      timeout = setTimeout(
        () => (setIsInteracting$.value = false),
        inactivityTimeout,
      );
    };

    const listenerOptions = {
      capture: true,
      passive: true,
      signal: listenerAbort.signal,
    };

    // not `scroll`: that isn't always done by someone
    for (const type of EVENTS) {
      addEventListener(type, onInteraction, listenerOptions);
    }

    onInteraction();
  }

  return () => {
    listenerAbort.abort();
    abortTimeout();

    setIsInteracting$.value = true;
  };
});

export const isVisible$ = computed(() => {
  const isBrowserVisible = isBrowserVisible$.value;
  const isInteracting = setIsInteracting$.value;

  return isBrowserVisible && isInteracting;
});
