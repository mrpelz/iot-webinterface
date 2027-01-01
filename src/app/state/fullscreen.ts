import { signal } from '@preact/signals';

/** Whether something on a page is shown on the whole screen. */
export const isFullscreen$ = signal(false);
