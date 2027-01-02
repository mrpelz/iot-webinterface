import { ensureKeys } from '@mrpelz/misc-utils/oop';

import { serialized } from '../api.js';
import { TAreaTracking, TRoomTracking } from '../objects.js';
import { getRoomName } from '../state/navigation.js';
import { t } from '../state/translation.js';
import { useTypedEmitter } from './use-api.js';
import {
  getPeopleInRoom,
  getPeopleLabel,
  LocatedPerson,
} from './use-people.js';

/** Whether someone is in a room or a part of it, and who, see `use-people.ts`. */
export const useOccupancy = (
  tracking?: TAreaTracking | TRoomTracking,
): {
  isOccupied: boolean | undefined;
  people: LocatedPerson[];
  states: readonly [occupied: string, empty: string];
} => {
  const { value: occupied } = useTypedEmitter(serialized(tracking?.occupied));
  const { value } = useTypedEmitter(serialized(tracking?.people));
  // strangers out of sight are only counted by room
  const { unknown } = ensureKeys((tracking ?? {}) as TRoomTracking, 'unknown');
  const { value: unknownValue } = useTypedEmitter(serialized(unknown));

  const room = getRoomName(serialized(tracking)?.$path) ?? null;
  const people = getPeopleInRoom(room, value, unknownValue);

  const states = ((): [string, string] => {
    // it can't always be told
    if (occupied === undefined || occupied === null) return ['—', '—'];

    return [getPeopleLabel(people) ?? t(($) => $.occupied), t(($) => $.empty)];
  })();

  return { isOccupied: occupied ?? undefined, people, states };
};
