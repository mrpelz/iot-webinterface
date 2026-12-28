import { computed, effect, signal } from '@preact/signals';

import { flags$ } from '../util/flags.js';

const getBrowserVisibility = () => document.visibilityState === 'visible';

const isBrowserVisible$ = signal(getBrowserVisibility());
document.addEventListener(
  'visibilitychange',
  () => (isBrowserVisible$.value = getBrowserVisibility()),
);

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
  const inactivityTimeout = flags$.inactivityTimeout.value;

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
