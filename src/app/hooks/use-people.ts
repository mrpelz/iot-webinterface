import { serialized } from '../api.js';
import { TRoomTracking } from '../objects.js';
import { building$, RoomName, rooms$ } from '../state/navigation.js';
import { getName, locale$, t } from '../state/translation.js';
import { getPercentage, NBSP } from '../util/string.js';
import { useTypedEmitter, useTypedEmitters } from './use-api.js';
import { useDateFromEpoch, useElapsedLabel } from './use-time-label.js';

/**
 * How people are told everywhere in the app:
 *
 * - They are where the tracker believes them to be, whether a camera sees them
 *   right now or not.
 * - Where they are shown one by one, it's told if they are out of sight, and if
 *   it isn't quite sure that they are there.
 * - What can't be told is said to be unknown, not that nobody is there.
 */
export type Person = {
  key: string | null;
  kind: 'guest' | 'member' | 'unknown';
  name: string | null;
};

/** Someone at home. */
export type LocatedPerson = Person & {
  /** Parts of the room, only told while they are seen. */
  areas: string[];
  confidence: number | null;
  key: string;
  room: RoomName | null;
  seen: boolean;
  /** Since when they are in the room. */
  since: number | null;
};

/** Below that, it's told how sure it is. */
const SURE = 0.8;

const kinds = ['member', 'guest', 'unknown'] as const;

export const personColors: Record<Person['kind'], string> = {
  guest: '#30d158',
  member: '#0a84ff',
  unknown: '#8e8e93',
};

export const getPersonName = ({ kind, name }: Person): string =>
  name ?? t(($) => $[kind === 'unknown' ? 'unknownPerson' : kind]);

/** Who there is, e.g. “Lennart +1” if there is someone else, or how many. */
export const getPeopleLabel = (people: Person[]): string | undefined => {
  if (people.length === 0) return undefined;

  const names = people.flatMap(({ name }) => name ?? []);
  const others = people.length - names.length;

  if (names.length === 0) {
    return t(($) => $.peopleCount, { count: others });
  }

  return [names.join(', '), others > 0 ? `+${others}` : []].flat().join(' ');
};

/** Where someone is, e.g. “Living Room · Couch”. */
export const getPlaceLabel = ({
  areas,
  room,
}: Pick<LocatedPerson, 'areas'> & { room: string | null }): string =>
  room
    ? [room, ...areas].map((name) => getName(name)).join(' · ')
    : t(($) => $.unknown);

/** How sure it is, unless there is hardly any doubt. */
export const getDoubtLabel = (
  confidence: number | null | undefined,
): string | undefined =>
  typeof confidence === 'number' && confidence < SURE
    ? t(($) => $.sure, { share: getPercentage(confidence) })
    : undefined;

export const getHeightLabel = (heightM: number): string =>
  `${heightM.toLocaleString(locale$.value, { maximumFractionDigits: 2 })}${NBSP}m`;

/** What to tell about someone in a picture, besides who and where they are. */
export const getPictureFacts = ({
  activity,
  heightM,
  identityConfidence,
  who,
}: {
  activity: string | null;
  heightM: number | null;
  identityConfidence: number;
  who: { uuid: string | null } | null;
}): string[] =>
  [
    activity ? getName(activity) : [],
    typeof heightM === 'number' ? getHeightLabel(heightM) : [],
    // whether it's really them, if they are recognized at all
    (who?.uuid && getDoubtLabel(identityConfidence)) || [],
  ].flat();

/** What else to tell about someone, next to their name and where they are. */
export const usePersonFacts = ({
  confidence,
  kind,
  name,
  seen,
  since,
}: LocatedPerson): string => {
  const elapsed = useElapsedLabel(useDateFromEpoch(since ?? undefined));

  return [
    // others don't have a name that would tell more
    kind === 'guest' && name ? t(($) => $.guest) : undefined,
    seen ? undefined : t(($) => $.outOfSight),
    getDoubtLabel(confidence),
    elapsed && t(($) => $.forTime, { time: elapsed }),
  ]
    .filter(Boolean)
    .join(' · ');
};

const createUnknown = (key: string, room: RoomName | null): LocatedPerson => ({
  areas: [],
  confidence: null,
  key,
  kind: 'unknown',
  name: null,
  room,
  seen: false,
  since: null,
});

const createMissing = (count: number, key: string, room: RoomName | null) =>
  Array.from({ length: Math.max(0, count) }, (_, index) =>
    createUnknown(`${key}-${index}`, room),
  );

const countUnknown = (people: Person[]) =>
  people.filter(({ kind }) => kind === 'unknown').length;

const sortPeople = (people: LocatedPerson[]) =>
  people.toSorted(
    (a, b) =>
      kinds.indexOf(a.kind) - kinds.indexOf(b.kind) ||
      (a.name ?? '').localeCompare(b.name ?? ''),
  );

/**
 * Who is in a room. Strangers out of sight are only counted by the tracker, but
 * belong to the others.
 */
export const getPeopleInRoom = (
  room: RoomName | null,
  people: unknown,
  unknown: number | null | undefined,
): LocatedPerson[] => {
  const listed = ((people ?? []) as Person[]).map((person, index) => {
    const key = person.key ?? `${room}-${index}`;

    return { ...createUnknown(key, room), ...person, key };
  });

  return sortPeople([
    ...listed,
    ...createMissing(
      (unknown ?? 0) - countUnknown(listed),
      `${room}-unknown`,
      room,
    ),
  ]);
};

const getTracking = (room: object) =>
  (room as { tracking?: TRoomTracking }).tracking;

/**
 * Members of the household as the tracker believes them to be. A room leaves out
 * those who may be one of the people seen in there.
 */
const useMembers = (): LocatedPerson[] => {
  const { people } = building$.value?.floorplanTracker ?? {};
  const members = people ? [people.mrpelz, people.tsia] : [];

  const confidences = useTypedEmitters(
    members.map(({ confidence }) => serialized(confidence)),
  );
  const names = useTypedEmitters(members.map(({ name }) => serialized(name)));
  const rooms = useTypedEmitters(members.map(({ room }) => serialized(room)));
  const since = useTypedEmitters(
    members.map((member) => serialized(member.since)),
  );

  return names.flatMap((name, index) =>
    name
      ? {
          ...createUnknown(name, (rooms[index] ?? null) as RoomName | null),
          confidence: confidences[index] ?? null,
          kind: 'member' as const,
          name,
          since: since[index] ?? null,
        }
      : [],
  );
};

/** Everyone at home, also those of whom it can't be told in which room. */
export const usePeople = (): LocatedPerson[] => {
  const rooms = (rooms$.value ?? []).flatMap((room) => {
    const tracking = getTracking(room);

    return tracking ? { name: room.$ as RoomName, tracking } : [];
  });
  const people = useTypedEmitters(
    rooms.map(({ tracking }) => serialized(tracking.people)),
  );
  const unknown = useTypedEmitters(
    rooms.map(({ tracking }) => serialized(tracking.unknown)),
  );

  const { home } = building$.value?.floorplanTracker ?? {};
  const { value: members } = useTypedEmitter(serialized(home?.members));
  const { value: guests } = useTypedEmitter(serialized(home?.guests));
  const { value: strangers = 0 } = useTypedEmitter(serialized(home?.unknown));
  const believed = useMembers();

  const inRooms = rooms.flatMap(({ name }, index) =>
    getPeopleInRoom(name, people[index], unknown[index]),
  );

  const getOthers = (kind: 'guest' | 'member', names: unknown) =>
    ((names ?? []) as string[])
      .filter((name) => inRooms.every((person) => person.name !== name))
      .map(
        (name) =>
          believed.find((person) => person.name === name) ?? {
            ...createUnknown(name, null),
            kind,
            name,
          },
      );

  return sortPeople([
    ...inRooms,
    ...getOthers('member', members),
    ...getOthers('guest', guests),
    ...createMissing(strangers - countUnknown(inRooms), 'home-unknown', null),
  ]);
};
