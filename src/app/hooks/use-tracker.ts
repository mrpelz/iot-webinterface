import { serialized } from '../api.js';
import { TTrackedCameras, TTrackedHome, TTrackedPerson } from '../objects.js';
import { getName, t } from '../state/translation.js';
import { useTypedEmitter, useTypedEmitters } from './use-api.js';
import { getPeopleLabel, LocatedPerson, usePeople } from './use-people.js';
import { useDateFromEpoch, useElapsedLabel } from './use-time-label.js';

type States = readonly [on: string, off: string];

/** Who is at home, see `use-people.ts`. */
export const useHome = (
  home: TTrackedHome,
): {
  isOccupied: boolean | undefined;
  people: LocatedPerson[];
  states: States;
} => {
  const { value: anyone } = useTypedEmitter(serialized(home.anyone));
  const people = usePeople();

  const isKnown = typeof anyone === 'boolean';

  return {
    isOccupied: anyone ?? undefined,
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
