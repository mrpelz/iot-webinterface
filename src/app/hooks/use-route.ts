import { effect, useComputed } from '@preact/signals';
import { createContext } from 'preact';
import { useContext, useEffect } from 'preact/hooks';

import { activeRoot$, activeStack$, cutStack } from '../state/stacks.js';

/** The route a component belongs to, and where: in which stack, how deep. */
export const RouteContext = createContext({ index: 0, root: '', route: '' });

/**
 * Whether the route is on top of the active stack, e.g. to pause updates while
 * it isn't. What's not on a stack (the sidebar) always counts as shown.
 */
export const useIsShown = (): boolean => {
  const { index, root } = useContext(RouteContext);

  return useComputed(() => {
    if (!root) return true;

    return (
      activeRoot$.value === root && activeStack$.value?.length === index + 1
    );
  }).value;
};

/**
 * For pages not worth returning to: closed as another stack gets opened, so
 * coming back to this one shows what was below.
 */
export const useCloseOnLeave = (): void => {
  const { index, root } = useContext(RouteContext);

  useEffect(
    () =>
      effect(() => {
        if (activeRoot$.value !== root) cutStack(root, index);
      }),
    [index, root],
  );
};
