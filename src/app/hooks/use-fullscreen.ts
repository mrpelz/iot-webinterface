import { useSizeClass } from '@mrpelz/uikit-ish';
import { RefObject } from 'preact';
import { useEffect, useState } from 'preact/hooks';

import { isFullscreen$ } from '../state/fullscreen.js';
import { useIsShown } from './use-route.js';
import { useScreensaverInhibition } from './use-screensaver-inhibition.js';
import { useSwipeAway } from './use-swipe-away.js';

const enter = (element: HTMLElement, isCompact: boolean) => {
  // on iPhones, only a video could do that, without anything above it
  if (isCompact || !document.fullscreenEnabled) {
    element.showPopover();
    return;
  }

  element.requestFullscreen().catch(() => {
    // noop
  });
};

const leave = (element: HTMLElement) => {
  element.hidePopover();

  if (document.fullscreenElement !== element) return;
  document.exitFullscreen();
};

/**
 * Shows an element on the whole screen, with everything in it. Where there is
 * little room, it only fills the app: for that, it has to be a `popover`, and
 * it's closed by swiping it away, too. It stays the same element, so e.g. a
 * video in it goes on.
 */
export const useFullscreen = (
  ref: RefObject<HTMLElement | null>,
): [isFullscreen: boolean, toggle: () => void] => {
  const isCompact = useSizeClass() === 'compact';
  const isShown = useIsShown();
  const [isFullscreen, setFullscreen] = useState(false);

  // it's also left by others: the escape key, or going back on Android
  useEffect(() => {
    const { current: element } = ref;
    if (!element) return undefined;

    const abort = new AbortController();
    const { signal } = abort;

    element.addEventListener(
      'fullscreenchange',
      () => setFullscreen(document.fullscreenElement === element),
      { signal },
    );
    element.addEventListener(
      'toggle',
      ({ newState }) => setFullscreen(newState === 'open'),
      { signal },
    );

    return () => abort.abort();
  }, [ref]);

  useEffect(() => {
    if (!isFullscreen) return undefined;

    isFullscreen$.value = true;

    return () => {
      isFullscreen$.value = false;
    };
  }, [isFullscreen]);

  useScreensaverInhibition(isFullscreen);

  // e.g. by going back with a gesture of the browser
  useEffect(() => {
    if (!isShown && ref.current) leave(ref.current);
  }, [isShown, ref]);

  useSwipeAway(ref, () => {
    if (!ref.current) return;

    leave(ref.current);
    // the event for it only comes after the next picture
    setFullscreen(false);
  });

  const toggle = () => {
    if (!ref.current) return;

    if (isFullscreen) leave(ref.current);
    else enter(ref.current, isCompact);
  };

  return [isFullscreen, toggle];
};
