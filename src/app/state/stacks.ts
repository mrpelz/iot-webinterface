import { computed, effect, signal } from '@preact/signals';

import { getPath, getSegments } from '../util/path.js';
import { previous, readOnly } from '../util/signal.js';
import { isiPWA, isPWA } from '../util/useragent.js';
import { setMenuVisible } from './menu.js';

/**
 * The routes opened on top of each other: the root (a page of the sidebar,
 * each has a stack of its own), then any other routes, pages or `$id`s of
 * objects.
 *
 * A stack is kept when another one gets opened. Closing or resetting it is
 * up to the app.
 */
export type Stack = readonly [root: string, ...routes: string[]];

const [initialRoot, ...initialRoutes] = getSegments(location.pathname);

const setStacks$ = signal<readonly Stack[]>(
  initialRoot ? [[initialRoot, ...initialRoutes]] : [],
);
const setActiveRoot$ = signal(initialRoot);

export const stacks$ = readOnly(setStacks$);

export const [previousRoot$, activeRoot$] = previous(setActiveRoot$);

export const activeStack$ = computed(() =>
  stacks$.value.find(([root]) => root === activeRoot$.value),
);

const setStack = (stack: Stack): void => {
  const [root] = stack;

  setStacks$.value = setStacks$
    .peek()
    .map((other) => (other[0] === root ? stack : other));
};

export const openStack = (root: string): void => {
  const stacks = setStacks$.peek();

  if (stacks.every(([other]) => other !== root)) {
    setStacks$.value = [...stacks, [root]];
  }

  setActiveRoot$.value = root;
};

export const closeStacks = (): void => {
  setStacks$.value = [];
  setActiveRoot$.value = undefined;
};

/** Removes the routes of a stack from `index` on, its root always stays. */
export const cutStack = (root: string, index: number): void => {
  const stack = setStacks$.peek().find(([other]) => other === root);
  if (!stack || stack.length <= Math.max(1, index)) return;

  setStack([root, ...stack.slice(1, index)]);
};

/**
 * Opens a route on top of the active stack.
 *
 * Its page is rendered next to the screen first, in a frame of its own. The
 * slide starts with the next frame: rendered in the same one, the page would
 * take its time from the slide, which would begin somewhere in the middle.
 */
export const pushRoute = (route: string): void => {
  requestAnimationFrame(() => {
    const stack = activeStack$.peek();
    if (stack) setStack([...stack, route]);
  });
};

export const popRoute = (): void => {
  const stack = activeStack$.peek();
  if (stack) cutStack(stack[0], stack.length - 1);
};

/** Goes back to the root of the active stack. */
export const resetStack = (): void => {
  const root = activeRoot$.peek();
  if (root) cutStack(root, 1);
};

/**
 * The URL shows the active stack. The browser's back button closes its top
 * route: there is always an entry to go back to, which gets added again.
 *
 * Not on the home screen of iOS: there is no such button, but with an entry to
 * go back to, the system has a back gesture. It would get in the way of the
 * one of `Navigation`, which is all that's needed.
 */
if (!isiPWA) {
  const initialPath = location.pathname;

  history.replaceState({ root: true }, '', '/');
  history.pushState(undefined, '', initialPath);

  let isInitialized = false;
  addEventListener('popstate', (event) => {
    if (event.state?.root) {
      if (!isPWA && isInitialized) {
        setMenuVisible(true);
      }

      history.pushState(
        undefined,
        '',
        getPath([...(activeStack$.value ?? [])]),
      );
    }

    popRoute();
  });

  setTimeout(() => (isInitialized = true), 0);
}

effect(() => {
  if (!activeStack$.value) return;

  history.replaceState(undefined, '', getPath([...activeStack$.value]));
});
