import { useEffect } from 'preact/hooks';

import { inhibitScreensaver } from '../state/inhibition.js';

/** Keeps the screensaver away as long as something is going on. */
export const useScreensaverInhibition = (isInhibited: boolean): void =>
  useEffect(
    () => (isInhibited ? inhibitScreensaver() : undefined),
    [isInhibited],
  );
