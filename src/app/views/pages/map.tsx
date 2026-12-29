import './map.css';

import { sfViewfinder } from '@bradleyhodges/sfsymbols/sfViewfinder';
import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { Button, Symbol, useAnchorSize } from '@mrpelz/uikit-ish';
import { FunctionComponent, RefObject } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';

import { serialized } from '../../api.js';
import { getLampColor } from '../../colors.js';
import { useTypedEmitter, useTypedEmitters } from '../../hooks/use-api.js';
import { getPersonName, usePeople } from '../../hooks/use-people.js';
import { useIsShown } from '../../hooks/use-route.js';
import { useWidth } from '../../hooks/use-width.js';
import {
  TBrightnessActuator,
  TOpenSensor,
  TRoomTracking,
} from '../../objects.js';
import { selectedRoom$, selectRoom } from '../../state/map.js';
import { building$, RoomName, rooms$ } from '../../state/navigation.js';
import { getName, t } from '../../state/translation.js';
import { elements$ } from './map-elements.js';
import { ISLAND_WIDTH, isTooNarrow } from './map-island.js';
import { NamedPerson, PersonNames } from './map-labels.js';
import { LampOnMap } from './map-lamps.js';
import { SunOnMap } from './map-light.js';
import { Markers } from './map-markers.js';
import { openings } from './map-openings.js';
import { getCenter, getPlace, MapRoom, mapRooms, Point } from './map-rooms.js';
import { MapScene, PersonOnMap, RoomOnMap, showMap } from './map-scene.js';

// next to each other, if there are several
const getFreePlace = (room: MapRoom, index: number): Point => {
  const [x, y] = getCenter(room);

  return [x + (index % 3) * 0.6, y + Math.floor(index / 3) * 0.6];
};

type Position = { x: number; y: number };

/** Everyone whose room is known, those out of sight just somewhere in there. */
const usePeopleOnMap = (): (NamedPerson & PersonOnMap)[] => {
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

/** The lamps which are on, as far as they have a place. */
const useLampsOnMap = (): LampOnMap[] => {
  const lamps = elements$.value.flatMap(({ room, things }) =>
    things
      .map((thing) => serialized(thing as TBrightnessActuator))
      .filter(({ topic }) => topic === 'lighting')
      .map((lamp) => ({ lamp, name: String(lamp.$path?.at(-1)), room })),
  );

  const areOn = useTypedEmitters(
    lamps.map(({ lamp }) => serialized(lamp.main)),
  );
  // most can only be on or off
  const brightnesses = useTypedEmitters(
    lamps.map(({ lamp }) =>
      serialized(ensureKeys(lamp, 'brightness').brightness),
    ),
  ) as (number | null | undefined)[];

  return lamps.flatMap(({ name, room }, index) =>
    areOn[index]
      ? {
          brightness: brightnesses[index] ?? 1,
          color: getLampColor(name),
          key: [room, name].join('.'),
        }
      : [],
  );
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

type MapOptions = Parameters<typeof showMap>[1];

const ROTATING: MapOptions = { isRotating: true };

const LiveMap: FunctionComponent<{
  onLoad?: (scene: MapScene) => void;
  options: MapOptions;
}> = ({ onLoad, options }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<MapScene>();

  useEffect(() => {
    const { current: element } = ref;
    if (!element) return undefined;

    const showing = showMap(element, options);
    showing.then((next) => {
      setScene(next);
      onLoad?.(next);
    });

    return () => {
      showing.then(({ remove }) => remove());
    };
  }, [onLoad, options]);

  const people = usePeopleOnMap();
  const rooms = useRoomsOnMap();
  const areOpen = useAreOpen();
  const lamps = useLampsOnMap();
  const sun = useSunOnMap();
  const isShown = useIsShown();

  useEffect(() => {
    if (isShown) scene?.update({ areOpen, lamps, people, rooms, sun });
  });

  return (
    <>
      <div
        ref={ref}
        className="map"
      />
      <div className="map-markers">
        {scene ? (
          <PersonNames
            canBePressed={!options.isRotating}
            people={people}
            scene={scene}
          />
        ) : null}
      </div>
    </>
  );
};

/** The map turning by itself, only to be looked at. */
export const RotatingMap: FunctionComponent = () => (
  <LiveMap options={ROTATING} />
);

/** How much of the map the island covers, see `MapIsland`. */
const useCover = (map: RefObject<Element | null>) => {
  const isBelow = isTooNarrow(useWidth(map));
  const height = useAnchorSize('block-end');

  return useMemo(
    () =>
      isBelow ? { bottom: height, left: 0 } : { bottom: 0, left: ISLAND_WIDTH },
    [height, isBelow],
  );
};

/** The map as a page: a press on a room flies there, all else opens its details. */
export const HomeMap: FunctionComponent = () => {
  const [scene, setScene] = useState<MapScene>();
  const [isTurned, setTurned] = useState(false);

  const { value: room } = selectedRoom$;
  useEffect(() => scene?.focus(room), [room, scene]);

  const ref = useRef<HTMLDivElement>(null);
  const cover = useCover(ref);
  useEffect(() => scene?.setInsets(cover), [cover, scene]);

  return (
    <>
      <LiveMap
        options={useMemo(
          () => ({
            onRoomClick: selectRoom,
            onTurn: setTurned,
          }),
          [],
        )}
        onLoad={setScene}
      />
      <div
        ref={ref}
        className="map-markers"
      >
        {scene ? (
          <Markers
            room={room}
            scene={scene}
          />
        ) : null}
      </div>
      {isTurned ? (
        <Button.Root
          aria-label={t(($) => $.resetView)}
          className="map-reset"
          shape="circle"
          // above the island, as far as there is room
          style={{ insetBlockEnd: `min(${cover.bottom + 16}px, 50%)` }}
          variant="glass"
          onClick={() => scene?.focus(room)}
        >
          <Button.Icon>
            <Symbol icon={sfViewfinder} />
          </Button.Icon>
        </Button.Root>
      ) : null}
    </>
  );
};
