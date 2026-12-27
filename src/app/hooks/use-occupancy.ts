import { serialized } from '../api.js';
import { TRoomTracking } from '../objects.js';
import { getLabel, getTranslationFallback } from '../state/translation.js';
import { useTypedEmitter } from './use-api.js';

/** Someone the tracker sees, or saw entering or leaving. */
export type Person = {
  key: string | null;
  kind: 'guest' | 'member' | 'unknown';
  name: string | null;
  time?: number;
};

export const getPersonName = ({ kind, name }: Person): string =>
  name ?? getLabel(kind === 'unknown' ? 'unknownPerson' : kind);

/** Who there is, e.g. “Lennart +1” if there is someone else, or how many. */
const getPeopleLabel = (people: Person[]): string | undefined => {
  if (people.length === 0) return undefined;

  const names = people.flatMap(({ name }) => name ?? []);
  const others = people.length - names.length;

  if (names.length === 0) {
    const unit = others === 1 ? 'person' : 'people';

    return `${others} ${getTranslationFallback(unit).value}`;
  }

  return [names.join(', '), others > 0 ? `+${others}` : []].flat().join(' ');
};

/** Whether someone is in a room, and who. */
export const useOccupancy = (
  tracking?: TRoomTracking,
): {
  isOccupied: boolean | undefined;
  people: Person[];
  states: readonly [occupied: string, empty: string];
} => {
  const { value: occupied } = useTypedEmitter(serialized(tracking?.occupied));
  const { value } = useTypedEmitter(serialized(tracking?.people));

  const people = (value ?? []) as Person[];

  const states = ((): [string, string] => {
    // it can't always be told
    if (occupied === undefined || occupied === null) return ['—', '—'];

    return [getPeopleLabel(people) ?? getLabel('occupied'), getLabel('empty')];
  })();

  return { isOccupied: occupied ?? undefined, people, states };
};
