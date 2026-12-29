import { signal } from '@preact/signals';

import { readOnly } from '../util/signal.js';
import type { RoomName } from './navigation.js';

/**
 * What is selected on the map: a room, something in there or someone (by the
 * `key` of what's on the map), or nothing.
 */
export type Selection = { key?: string; room?: RoomName };

const setSelection$ = signal<Selection>({});

export const selection$ = readOnly(setSelection$);

export const select = (selection: Selection): void => {
  setSelection$.value = selection;
};

/** From something to the room it's selected in, from there to all of the map. */
export const selectLess = (): void => {
  const { key, room } = setSelection$.peek();

  select(key && room ? { room } : {});
};
