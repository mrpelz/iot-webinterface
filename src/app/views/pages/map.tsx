import './map.css';

import { sfViewfinder } from '@bradleyhodges/sfsymbols/sfViewfinder';
import { Button, Symbol } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';

import { serialized } from '../../api.js';
import { useTypedEmitter, useTypedEmitters } from '../../hooks/use-api.js';
import { getPersonName, Person } from '../../hooks/use-occupancy.js';
import { useIsShown } from '../../hooks/use-route.js';
import { TOpenSensor, TRoomTracking, TTrackedPerson } from '../../objects.js';
import { building$, RoomName, rooms$ } from '../../state/navigation.js';
import { pushRoute } from '../../state/stacks.js';
import { getName, t } from '../../state/translation.js';
import { SunOnMap } from './map-light.js';
import { openings } from './map-openings.js';
import { getCenter, getPlace, MapRoom, mapRooms, Point } from './map-rooms.js';
import { PersonOnMap, RoomOnMap, showMap } from './map-scene.js';

type LocatedPerson = Person & {
  key: string;
  /** Only while a camera sees them. */
  position: { x: number; y: number } | null;
  room: RoomName | null;
};

// not all at the same place, if there are several
const getFreePlace = (room: MapRoom, index: number): Point => {
  const [x, y] = getCenter(room);

  return [x + (index % 2) * 0.7, y];
};

/** A member of the household who is at home, and the room they should be in. */
const useMember = (person?: TTrackedPerson): LocatedPerson | undefined => {
  const { value: isHome } = useTypedEmitter(serialized(person?.home));
  const { value: key } = useTypedEmitter(serialized(person?.key));
  const { value: name } = useTypedEmitter(serialized(person?.name));
  const { value: room } = useTypedEmitter(serialized(person?.room));

  if (!isHome || !key) return undefined;

  return {
    key,
    kind: 'member',
    name: name ?? null,
    position: null,
    room: (room ?? null) as RoomName | null,
  };
};

/** Everyone in a known room: those who are seen, and members out of sight. */
const usePeopleOnMap = (): PersonOnMap[] => {
  const { people } = building$.value?.floorplanTracker ?? {};

  const { value } = useTypedEmitter(serialized(people?.main));
  const seen = (value ?? []) as LocatedPerson[];

  const outOfSight = [useMember(people?.mrpelz), useMember(people?.tsia)]
    .filter((person) => person !== undefined)
    .filter(({ key }) => seen.every((person) => person.key !== key));

  return [...seen, ...outOfSight].flatMap((person, index) => {
    const { key, kind, position } = person;
    const room = person.room && mapRooms[person.room];
    if (!room) return [];

    return {
      isSeen: Boolean(position),
      key,
      kind,
      label: getPersonName(person),
      place: position ? getPlace(room, position) : getFreePlace(room, index),
    };
  });
};

/** The rooms and whether someone is there, as far as the tracker knows them. */
const useRoomsOnMap = (): RoomOnMap[] => {
  const rooms = (rooms$.value ?? []).flatMap((room) => {
    const { $: name, tracking } = room as {
      $: RoomName;
      tracking?: TRoomTracking;
    };

    return tracking ? { name, tracking } : [];
  });

  const areOccupied = useTypedEmitters(
    rooms.map(({ tracking }) => serialized(tracking.occupied)),
  );
  const areas = useTypedEmitters(
    rooms.map(({ tracking }) => serialized(tracking.areas)),
  );

  return rooms.map(({ name }, index) => ({
    isOccupied: areOccupied[index] ?? false,
    label: getName(name),
    name,
    occupiedAreas: (areas[index] ?? []) as string[],
  }));
};

/** Which of the `openings` are open, as far as there is a sensor. */
const useAreOpen = (): boolean[] => {
  const sensors = openings.map(({ sensor }) => {
    if (!sensor) return undefined;

    const [roomName, name] = sensor;
    const room = rooms$.value?.find(({ $ }) => $ === roomName);

    return (room as Record<string, TOpenSensor> | undefined)?.[name];
  });

  return useTypedEmitters(
    sensors.map((sensor) => serialized(sensor?.open.main)),
  ).map(Boolean);
};

// as long as it isn't known: on a day in spring, in the afternoon
const DEFAULT_SUN = { azimuth: 225, elevation: 40 };

const useSunOnMap = (): SunOnMap => {
  const { value: azimuth } = useTypedEmitter(
    serialized(building$.value?.sunElevation.azimuth),
  );
  const { value: elevation } = useTypedEmitter(
    serialized(building$.value?.sunElevation.main),
  );

  return typeof azimuth === 'number' && typeof elevation === 'number'
    ? { azimuth, elevation }
    : DEFAULT_SUN;
};

export const HomeMap: FunctionComponent<{ isRotating?: boolean }> = ({
  isRotating = false,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<Awaited<ReturnType<typeof showMap>>>();
  const [isTurned, setTurned] = useState(false);

  useEffect(() => {
    const { current: element } = ref;
    if (!element) return undefined;

    const showing = showMap(
      element,
      isRotating
        ? { isRotating }
        : { onRoomClick: pushRoute, onTurn: () => setTurned(true) },
    );
    showing.then(setScene);

    return () => {
      showing.then(({ remove }) => remove());
    };
  }, [isRotating]);

  const people = usePeopleOnMap();
  const rooms = useRoomsOnMap();
  const areOpen = useAreOpen();
  const sun = useSunOnMap();
  const isShown = useIsShown();

  useEffect(() => {
    if (isShown) scene?.update({ areOpen, people, rooms, sun });
  });

  return (
    <>
      <div
        ref={ref}
        className="map"
      />
      {isTurned ? (
        <Button.Root
          aria-label={t(($) => $.resetView)}
          className="map-reset"
          shape="circle"
          variant="glass"
          onClick={() => {
            scene?.reset();
            setTurned(false);
          }}
        >
          <Button.Icon>
            <Symbol icon={sfViewfinder} />
          </Button.Icon>
        </Button.Root>
      ) : null}
    </>
  );
};
