import { serialized } from '../api.js';
import { TRoomTracking } from '../objects.js';
import { RoomName } from '../state/navigation.js';
import { t } from '../state/translation.js';
import { useTypedEmitter } from './use-api.js';
import {
  getPeopleInRoom,
  getPeopleLabel,
  LocatedPerson,
} from './use-people.js';

/** Whether someone is in a room, and who, see `use-people.ts`. */
export const useOccupancy = (
  tracking?: TRoomTracking,
): {
  isOccupied: boolean | undefined;
  people: LocatedPerson[];
  states: readonly [occupied: string, empty: string];
} => {
  const { value: occupied } = useTypedEmitter(serialized(tracking?.occupied));
  const { value } = useTypedEmitter(serialized(tracking?.people));
  const { value: unknown } = useTypedEmitter(serialized(tracking?.unknown));

  // `[…, room, 'tracking']`
  const room = serialized(tracking)?.$path?.at(-2) as RoomName;
  const people = getPeopleInRoom(room, value, unknown);

  const states = ((): [string, string] => {
    // it can't always be told
    if (occupied === undefined || occupied === null) return ['—', '—'];

    return [getPeopleLabel(people) ?? t(($) => $.occupied), t(($) => $.empty)];
  })();

  return { isOccupied: occupied ?? undefined, people, states };
};
