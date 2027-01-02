import './map.css';

import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { ActivityIndicator, useAnchorSize } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/hooks';

import { serialized } from '../../api.js';
import { getLampColor } from '../../colors.js';
import { useTypedEmitter, useTypedEmitters } from '../../hooks/use-api.js';
import { getPersonName, usePeople } from '../../hooks/use-people.js';
import { useIsShown } from '../../hooks/use-route.js';
import {
  TBrightnessActuator,
  TOpenSensor,
  TRoomTracking,
} from '../../objects.js';
import {
  isTurned$,
  selectedRoom$,
  selectRoom,
  setTurned,
} from '../../state/map.js';
import { building$, RoomName, rooms$ } from '../../state/navigation.js';
import { getName, t } from '../../state/translation.js';
import { withTimeout } from '../../util/timeout.js';
import { elements$ } from './map-elements.js';
import { NamedPerson, PersonNames } from './map-labels.js';
import { LampOnMap } from './map-lamps.js';
import { SunOnMap } from './map-light.js';
import { Markers } from './map-markers.js';
import { openings } from './map-openings.js';
import { getCenter, getPlace, MapRoom, mapRooms, Point } from './map-rooms.js';
import {
  leaveWebGPU,
  MapScene,
  PersonOnMap,
  RoomOnMap,
  showMap,
} from './map-scene.js';

// next to each other, if there are several
const getFreePlace = (room: MapRoom, index: number): Point => {
  const [x, y] = getCenter(room);

  return [x + (index % 3) * 0.6, y + Math.floor(index / 3) * 0.6];
};

type Position = { x: number; y: number };

/**
 * Everyone whose room is known. Those out of sight are where they were seen last,
 * if that was in the same room, or just somewhere in there.
 */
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

  const lastPlaces = useRef(
    new Map<string, { place: Point; room: RoomName }>(),
  );

  const located = people.flatMap((person) => {
    const { kind, name, room: roomName } = person;
    const room = roomName && mapRooms[roomName];
    if (!room) return [];

    // The tracker's key is made up for someone it isn't sure about, and changes
    // once it is. So those with a name are told apart by that.
    const key = name ?? person.key;

    const position = positions.get(person.key);
    if (position) {
      const place = getPlace(room, position);
      lastPlaces.current.set(key, { place, room: roomName });
    }
    const last = lastPlaces.current.get(key);

    return {
      isSeen: Boolean(position),
      key,
      kind,
      label: getPersonName(person),
      place: last?.room === roomName ? last.place : undefined,
      room,
    };
  });

  return located.map((person) => {
    const { place, room } = person;
    const others = located.filter(
      (other) => !other.place && other.room === room,
    );

    return {
      ...person,
      place: place ?? getFreePlace(room, others.indexOf(person)),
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

type MapOptions = Omit<Parameters<typeof showMap>[1], 'onLost'>;

// how long it may take until the map is there, and until it's tried again: at
// first, then longer with each attempt
const LOADING_TIME = 30_000;
const RETRY_TIME = 2000;

/** Shows the map in an element, again and again until that works. */
const useMapScene = (
  options: MapOptions,
  onChange?: (scene?: MapScene) => void,
) => {
  const ref = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<Error>();
  const [scene, setScene] = useState<MapScene>();

  useEffect(() => {
    const { current: element } = ref;
    if (!element) return undefined;

    let isCurrent = true;
    let timeout: ReturnType<typeof setTimeout> | undefined;

    const show = (next?: MapScene, reason?: Error) => {
      setScene(next);
      setError(reason);
      onChange?.(next);
    };

    const fail = (reason: Error) => {
      leaveWebGPU();
      if (!isCurrent) return;

      // eslint-disable-next-line no-console
      console.error('error showing the map', reason);

      show(undefined, reason);
      timeout ??= setTimeout(
        () => setAttempt(attempt + 1),
        RETRY_TIME * (attempt + 1),
      );
    };

    const showing = showMap(element, { ...options, onLost: fail });
    withTimeout(showing, LOADING_TIME * (attempt + 1), 'map')
      .then((next) => {
        if (isCurrent) show(next);
      })
      .catch(fail);

    return () => {
      isCurrent = false;
      clearTimeout(timeout);
      showing
        .then(({ remove }) => remove())
        .catch(() => {
          // there is nothing to remove
        });
    };
  }, [attempt, onChange, options]);

  return { attempt, error, ref, scene };
};

const LiveMap: FunctionComponent<{
  coveredHeight?: number;
  onChange?: (scene?: MapScene) => void;
  options: MapOptions;
}> = ({ coveredHeight, onChange, options }) => {
  const { attempt, error, ref, scene } = useMapScene(options, onChange);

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
        // one that is given up may still add something to its element
        key={attempt}
        ref={ref}
        className="map"
      />
      <div className="map-markers">
        {scene ? (
          <PersonNames
            canBePressed={options.isInteractive}
            people={people}
            scene={scene}
          />
        ) : (
          <div
            className="map-loading"
            // in the middle of what is free
            style={{ bottom: coveredHeight }}
          >
            <ActivityIndicator color="var(--color-ui-secondary-label)" />
            {error ? (
              <>
                <span>{t(($) => $.mapRetry)}</span>
                <span>{error.message}</span>
              </>
            ) : null}
          </div>
        )}
      </div>
    </>
  );
};

/** The map, or a room on it, only to be looked at. */
export const PassiveMap: FunctionComponent<{
  isRotating: boolean;
  room?: RoomName;
}> = ({ isRotating, room }) => (
  <LiveMap
    options={useMemo(
      () => ({ isInteractive: false, isRotating }),
      [isRotating],
    )}
    onChange={useCallback((scene?: MapScene) => scene?.focus(room), [room])}
  />
);

/**
 * How much of the map the island covers at the bottom, see `MapIsland`. Nothing
 * makes room for one at the side, it can be collapsed.
 */
const useCoveredHeight = () => {
  const isAtSide = useAnchorSize('inline-end') > 0;
  const height = useAnchorSize('block-end');

  return isAtSide ? 0 : height;
};

/** The map as a page: a press on a room flies there, all else opens its details. */
export const HomeMap: FunctionComponent = () => {
  const [scene, setScene] = useState<MapScene>();

  const { value: room } = selectedRoom$;
  useEffect(() => scene?.focus(room), [room, scene]);

  const { value: isTurned } = isTurned$;
  useEffect(() => {
    if (!isTurned) scene?.focus(selectedRoom$.peek());
  }, [isTurned, scene]);

  const coveredHeight = useCoveredHeight();
  useEffect(
    () => scene?.setCoveredHeight(coveredHeight),
    [coveredHeight, scene],
  );

  return (
    <>
      <LiveMap
        coveredHeight={coveredHeight}
        options={useMemo(
          () => ({
            isInteractive: true,
            onRoomClick: selectRoom,
            onTurn: setTurned,
          }),
          [],
        )}
        onChange={setScene}
      />
      <div className="map-markers">
        {scene ? (
          <Markers
            room={room}
            scene={scene}
          />
        ) : null}
      </div>
    </>
  );
};
