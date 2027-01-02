import { RefObject } from 'preact';
import { useContext, useLayoutEffect } from 'preact/hooks';

import { getScrollTop, setScrollTop } from '../state/stacks.js';
import { RouteContext } from './use-route.js';

// a page is laid out again in its first moments, e.g. once its bar is measured …
const SETTLE_TIME = 300;

// … and may take longer until it's as long as it was
const RESTORE_TIME = 2000;

/** Remembers how far a page is scrolled, for when it's mounted again. */
export const useScrollRestoration = (
  ref: RefObject<HTMLElement | null>,
): void => {
  const { index, root } = useContext(RouteContext);

  useLayoutEffect(() => {
    const { current: element } = ref;
    if (!element) return undefined;

    const abort = new AbortController();
    const { signal } = abort;

    const lastScrollTop = getScrollTop(root, index);
    const start = performance.now();
    let isRestoring = lastScrollTop > 0;

    const restore = () => {
      if (!isRestoring || signal.aborted) return;

      element.scrollTop = lastScrollTop;

      const isThere = Math.abs(element.scrollTop - lastScrollTop) <= 1;
      const time = performance.now() - start;
      isRestoring = time < (isThere ? SETTLE_TIME : RESTORE_TIME);
      requestAnimationFrame(restore);
    };
    restore();

    // whoever scrolls meanwhile, wants to be somewhere else
    const stop = () => (isRestoring = false);
    element.addEventListener('pointerdown', stop, { signal });
    element.addEventListener('wheel', stop, { passive: true, signal });

    element.addEventListener(
      'scroll',
      () => {
        if (!isRestoring) setScrollTop(root, index, element.scrollTop);
      },
      { passive: true, signal },
    );

    return () => abort.abort();
  }, [index, ref, root]);
};
