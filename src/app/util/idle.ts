// for Safari, which doesn't tell when there is nothing to do
const DELAY = 3000;

/** Calls back once there is nothing else to do. */
export const whenIdle = (callback: () => void): void => {
  if ('requestIdleCallback' in globalThis) {
    requestIdleCallback(callback);
    return;
  }

  setTimeout(callback, DELAY);
};
