/** By how far two fingers have moved what is below them, in px. */
type Move = (x: number, y: number) => void;

// What Chrome and Safari on a Mac tell for the smallest step of a mouse's wheel.
// All others are a multiple of it.
const WHEEL_STEP = 4.000_244_140_625;

/**
 * There is only one event for a wheel and for two fingers on a trackpad. It
 * tells the way in two units: for a trackpad, one of them is always three times
 * the other.
 */
const isTrackpad = (event: WheelEvent) => {
  const { deltaMode, deltaX, deltaY } = event;
  const { wheelDeltaY } = event as WheelEvent & { wheelDeltaY?: number };

  if (deltaX !== 0) return true;
  if (deltaY % WHEEL_STEP === 0) return false;

  return wheelDeltaY === undefined
    ? deltaMode === WheelEvent.DOM_DELTA_PIXEL
    : Math.round(wheelDeltaY / deltaY) === -3;
};

/**
 * Two fingers on a trackpad move the map, or turn it with the option key (Alt).
 * What isn't handled here zooms: spreading them (which counts as scrolling with
 * the control key) and the wheel of a mouse.
 */
export const handleTrackpad = (
  element: HTMLElement,
  { onMove, onTurn }: { onMove: Move; onTurn: Move },
): void => {
  element.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey || !isTrackpad(event)) return;

      // neither the page nor the controls of the map scroll or zoom, too
      event.preventDefault();
      event.stopPropagation();

      const { altKey, deltaX, deltaY } = event;
      (altKey ? onTurn : onMove)(-deltaX, -deltaY);
    },
    { capture: true, passive: false },
  );
};
