import { serialized } from '../api.js';
import { TTrackedCameras, TTrackedHome, TTrackedPerson } from '../objects.js';
import { getName, t } from '../state/translation.js';
import { useTypedEmitter, useTypedEmitters } from './use-api.js';
import { getPeopleLabel, Person } from './use-occupancy.js';
import { useDateFromEpoch, useElapsedLabel } from './use-time-label.js';

type States = readonly [on: string, off: string];

/** Who is at home, whether a camera sees them right now or not. */
export const useHome = (
  home: TTrackedHome,
): { isOccupied: boolean; people: Person[]; states: States } => {
  const { value: anyone } = useTypedEmitter(serialized(home.anyone));
  const { value: members } = useTypedEmitter(serialized(home.members));
  const { value: guests } = useTypedEmitter(serialized(home.guests));
  const { value: unknown } = useTypedEmitter(serialized(home.unknown));

  const people: Person[] = [
    ...((members ?? []) as string[]).map((name) => ({
      key: name,
      kind: 'member' as const,
      name,
    })),
    ...((guests ?? []) as string[]).map((name) => ({
      key: name,
      kind: 'guest' as const,
      name,
    })),
    // it isn't known who they are, just how many
    ...Array.from({ length: Number(unknown) }, () => ({
      key: null,
      kind: 'unknown' as const,
      name: null,
    })),
  ];

  const isKnown = typeof anyone === 'boolean';

  return {
    isOccupied: anyone ?? false,
    people,
    states: isKnown
      ? [getPeopleLabel(people) ?? t(($) => $.occupied), t(($) => $.nobodyHome)]
      : ['—', '—'],
  };
};

/** Where a member of the household is: a room, or since when they are away. */
export const useTrackedPerson = (
  person: TTrackedPerson,
): { isHome: boolean | undefined; states: States } => {
  const { value: isHome } = useTypedEmitter(serialized(person.home));
  const { value: room } = useTypedEmitter(serialized(person.room));
  const { value: awaySince } = useTypedEmitter(serialized(person.awaySince));

  const elapsed = useElapsedLabel(
    useDateFromEpoch(isHome === false ? (awaySince ?? undefined) : undefined),
  );

  if (typeof isHome !== 'boolean') {
    return { isHome: undefined, states: ['—', '—'] };
  }

  return {
    isHome,
    states: [
      // it can't always be told in which room
      room ? getName(room) : t(($) => $.atHome),
      [t(($) => $.away), elapsed ?? []].flat().join(' · '),
    ],
  };
};

/** How many of the cameras are watching, they can be told not to. */
export const useCameras = (
  cameras: TTrackedCameras,
): { isWatching: boolean; states: States } => {
  const all = [
    cameras.hallway,
    cameras.camera2,
    cameras.camera3,
    cameras.camera4,
  ];

  const connected = useTypedEmitters(
    all.map((camera) => serialized(camera.connected)),
  );
  const areNotWatching = useTypedEmitters(
    all.map((camera) => serialized(camera.privacy)),
  );

  const watching = connected.filter(
    (isConnected, index) => isConnected && !areNotWatching[index],
  );

  return {
    isWatching: watching.length > 0,
    states: [
      t(($) => $.membersOn, { all: all.length, on: watching.length }),
      t(($) => $[connected.some(Boolean) ? 'notWatching' : 'offline']),
    ],
  };
};
