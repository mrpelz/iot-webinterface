import { RefObject } from 'preact';
import { useEffect, useRef } from 'preact/hooks';

// less is a tap
const START_DISTANCE = 10;

// it's gone by pulling it that far down, as a part of the height …
const AWAY_DISTANCE = 0.2;

// … or by letting go of it that fast, in pixels per millisecond
const AWAY_SPEED = 0.3;

// how small it gets by pulling it down all the way
const MIN_SCALE = 0.5;

// a finger that has stopped for so long isn't fast anymore
const REST_TIME = 100;

const ANIMATION_TIME = 250;

type Place = { progress: number; scale: number; x: number; y: number };

const PLACE: Place = { progress: 0, scale: 1, x: 0, y: 0 };

/** Where it is while it's swiped, for the styles. */
const setPlace = (
  { dataset, style }: HTMLElement,
  { progress, scale, x, y }: Place,
) => {
  dataset.swiping = '';
  style.setProperty('--swipe-progress', String(progress));
  style.setProperty('--swipe-scale', String(scale));
  style.setProperty('--swipe-x', `${x}px`);
  style.setProperty('--swipe-y', `${y}px`);
};

const clearPlace = ({ dataset, style }: HTMLElement) => {
  delete dataset.swiping;
  for (const name of ['progress', 'scale', 'x', 'y']) {
    style.removeProperty(`--swipe-${name}`);
  }
};

const mix = (from: number, to: number, share: number) =>
  from + (to - from) * share;

const animate = (
  element: HTMLElement,
  from: Place,
  to: Place,
  onEnd: () => void,
) => {
  const start = performance.now();

  const onFrame = (now: number) => {
    const rest = 1 - Math.min(1, Math.max(0, now - start) / ANIMATION_TIME);
    // fast at first, then slower
    const share = 1 - rest ** 3;

    setPlace(element, {
      progress: mix(from.progress, to.progress, share),
      scale: mix(from.scale, to.scale, share),
      x: mix(from.x, to.x, share),
      y: mix(from.y, to.y, share),
    });

    if (rest > 0) requestAnimationFrame(onFrame);
    else onEnd();
  };
  requestAnimationFrame(onFrame);
};

/** Exactly above its parent, which has kept its place on the page. */
const getPlaceOnPage = (element: HTMLElement): Place => {
  const from = element.getBoundingClientRect();
  const to = (element.parentElement ?? element).getBoundingClientRect();

  return {
    progress: 1,
    // as what's in there fits into both
    scale:
      to.width / Math.min(from.width, (from.height * to.width) / to.height),
    x: to.left + to.width / 2 - (from.left + from.width / 2),
    y: to.top + to.height / 2 - (from.top + from.height / 2),
  };
};

/**
 * Lets an open popover be swiped away downwards, as iOS has it for videos: it
 * follows the finger, and goes back to its place on the page, or to the whole
 * screen if it was let go of too early.
 */
export const useSwipeAway = (
  ref: RefObject<HTMLElement | null>,
  onAway: () => void,
): void => {
  const onAwayRef = useRef(onAway);
  useEffect(() => {
    onAwayRef.current = onAway;
  });

  useEffect(() => {
    const { current: element } = ref;
    if (!element) return undefined;

    const abort = new AbortController();
    const { signal } = abort;

    let start: PointerEvent | undefined;
    let last: PointerEvent | undefined;
    let place: Place | undefined;
    let speed = 0;

    element.addEventListener(
      'pointerdown',
      (event) => {
        if (!event.isPrimary || !element.matches(':popover-open')) return;
        // still on its way
        if (element.dataset.swiping !== undefined) return;

        start = event;
        last = event;
        place = undefined;
        speed = 0;
      },
      { signal },
    );

    element.addEventListener(
      'pointermove',
      (event) => {
        if (!start || !last || event.pointerId !== start.pointerId) return;

        const x = event.clientX - start.clientX;
        const y = event.clientY - start.clientY;

        if (!place) {
          if (Math.hypot(x, y) < START_DISTANCE) return;

          if (y < Math.abs(x)) {
            start = undefined;
            return;
          }

          // so it isn't a tap on what's below the finger anymore
          element.setPointerCapture(event.pointerId);
        }

        const time = Math.max(1, event.timeStamp - last.timeStamp);
        // a finger isn't steady, so the last ones count as well
        speed = (speed + (event.clientY - last.clientY) / time) / 2;
        last = event;

        const progress = Math.min(1, Math.max(0, y / element.clientHeight));
        place = { progress, scale: mix(1, MIN_SCALE, progress), x, y };
        setPlace(element, place);
      },
      { signal },
    );

    const onLetGo = ({ timeStamp, type }: PointerEvent) => {
      const from = place;
      if (last && timeStamp - last.timeStamp > REST_TIME) speed = 0;
      start = undefined;
      place = undefined;
      if (!from) return;

      const isAway =
        type === 'pointerup' &&
        speed > -AWAY_SPEED &&
        (from.progress > AWAY_DISTANCE || speed > AWAY_SPEED);

      animate(element, from, isAway ? getPlaceOnPage(element) : PLACE, () => {
        if (isAway) onAwayRef.current();
        clearPlace(element);
      });
    };
    element.addEventListener('pointerup', onLetGo, { signal });
    element.addEventListener('pointercancel', onLetGo, { signal });

    return () => abort.abort();
  }, [ref]);
};
