import { computed, effect, signal } from '@preact/signals';

import { activeRoot$, dropInitialStack, stacks$ } from './stacks.js';
import { isVisible$ } from './visibility.js';

// how long the pages of a stack stay after it was left, to be back at once
const KEEP_TIME = 60_000;

const roots$ = signal<readonly string[]>([]);

const timeouts = new Map<string, ReturnType<typeof setTimeout>>();

const unmount = (root: string) => {
  clearTimeout(timeouts.get(root));
  timeouts.delete(root);

  roots$.value = roots$.peek().filter((other) => other !== root);
  dropInitialStack(root);
};

effect(() => {
  const root = activeRoot$.value;
  if (!root) return undefined;

  clearTimeout(timeouts.get(root));
  roots$.value = [...new Set([...roots$.peek(), root])];

  // as another one gets opened
  return () => {
    timeouts.set(
      root,
      setTimeout(() => unmount(root), KEEP_TIME),
    );
  };
});

// without anyone there, it doesn't matter how long it takes to come back
effect(() => {
  if (isVisible$.value) return;

  for (const root of roots$.peek()) {
    if (root !== activeRoot$.peek()) unmount(root);
  }
});

/**
 * The stacks whose pages are there, hidden or not. All others are only known by
 * their routes and how far these were scrolled.
 */
export const mountedStacks$ = computed(() =>
  stacks$.value.filter(([root]) => roots$.value.includes(root)),
);
