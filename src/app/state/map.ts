import { signal } from '@preact/signals';

import { readOnly } from '../util/signal.js';
import type { RoomName } from './navigation.js';

const setSelectedRoom$ = signal<RoomName | undefined>();

/** The room which is looked at on the map, if it isn't all of it. */
export const selectedRoom$ = readOnly(setSelectedRoom$);

export const selectRoom = (name?: RoomName): void => {
  setSelectedRoom$.value = name;
};

const setIsTurned$ = signal(false);

/** Whether the map was turned, moved or zoomed by hand. */
export const isTurned$ = readOnly(setIsTurned$);

/** With `false`, it flies back to where it was. */
export const setTurned = (isTurned: boolean): void => {
  setIsTurned$.value = isTurned;
};
