import { signal } from '@preact/signals';

import { readOnly } from './signal.js';

const getScreenSize = () => ({ height: innerHeight, width: innerWidth });

const setScreenSize$ = signal(getScreenSize());
addEventListener('resize', () => (setScreenSize$.value = getScreenSize()));

/** How much room there is for the app, in px. */
export const screenSize$ = readOnly(setScreenSize$);
