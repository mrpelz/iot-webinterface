import './map.css';

import { sfViewfinder } from '@bradleyhodges/sfsymbols/sfViewfinder';
import { Button, Symbol } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';

import { serialized } from '../../api.js';
import { useTypedEmitter, useTypedEmitters } from '../../hooks/use-api.js';
import { getPersonName, usePeople } from '../../hooks/use-people.js';
import { useIsShown } from '../../hooks/use-route.js';
import { TOpenSensor, TRoomTracking } from '../../objects.js';
import { building$, RoomName, rooms$ } from '../../state/navigation.js';
import { pushRoute } from '../../state/stacks.js';
import { getName, t } from '../../state/translation.js';
import { SunOnMap } from './map-light.js';
import { openings } from './map-openings.js';
import { getCenter, getPlace, MapRoom, mapRooms, Point } from './map-rooms.js';
import { PersonOnMap, RoomOnMap, showMap } from './map-scene.js';

// next to each other, if there are several
const getFreePlace = (room: MapRoom, index: number): Point => {
  const [x, y] = getCenter(room);

  return [x + (index % 3) * 0.6, y + Math.floor(index / 3) * 0.6];
};

type Position = { x: number; y: number };

/** Everyone whose room is known, those out of sight just somewhere in there. */
const usePeopleOnMap = (): PersonOnMap[] => {
  const people = usePeople();

  const { value } = useTypedEmitter(
    serialized(building$.value?.floorplanTracker.people.main),
  );
  const positions = new Map(
    ((value ?? []) as { key: string; position: Position | null }[]).map(
      ({ key, position }) => [key, position],
    ),
  );

  return people.flatMap((person) => {
    const { key, kind, seen } = person;
    const room = person.room && mapRooms[person.room];
    if (!room) return [];

    const position = positions.get(key);
    const outOfSight = people.filter(
      (other) => other.room === person.room && !positions.get(other.key),
    );

    return {
      isSeen: seen,
      key,
      kind,
      label: getPersonName(person),
      place: position
        ? getPlace(room, position)
        : getFreePlace(room, outOfSight.indexOf(person)),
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
