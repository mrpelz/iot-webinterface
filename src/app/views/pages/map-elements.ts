import { computed } from '@preact/signals';

import { getId, serialized } from '../../api.js';
import { api } from '../../main.js';
import { building$, RoomName, rooms$ } from '../../state/navigation.js';
import places from './map-elements.json' with { type: 'json' };
import { openings } from './map-openings.js';
import { getPlace, MapRoom, mapRooms } from './map-rooms.js';
import type { Place } from './map-scene.js';

/** What can be selected on the map. */
export type MapElement = {
  /** What there are cards of. */
  cards: object[];
  key: string;
  /** What it is: several, if they are at the same place. */
  things: object[];
};

export type PlacedElement = MapElement & { place: Place; room: RoomName };

type Room = Record<string, object | undefined> & {
  devices?: Record<string, { device?: object } | undefined>;
};

/** From one end to the other, in the coordinates of the floorplan-tracker. */
type TrackedPlaces = [x: number, y: number, height: number][];

/** What a device is about if nothing else is known by its name. */
const MEASURED = [
  'brightness',
  'hmmdMotion',
  'humidity',
  'input',
  'motion',
  'pressure',
  'temperature',
  'tvoc',
];

const getKind = (object?: object) => (object as { $?: string } | undefined)?.$;

/** What was asked for by a name (see `make place`): a thing or a device. */
const getElement = (room: Room, name: string): MapElement | undefined => {
  const thing = room[name];
  const device = room.devices?.[name]?.device;

  const isMeasured = MEASURED.includes(getKind(thing) ?? '');
  if (thing && !(device && isMeasured)) {
    return { cards: [thing], key: name, things: [thing] };
  }
  if (!device) return undefined;

  // all of what it measures, as far as the room has it
  const path = api.findPath(getId(device))?.slice(0, -1) ?? [];
  const cards = Object.values(room).filter(
    (object): object is object =>
      MEASURED.includes(getKind(object) ?? '') &&
      api.isWithin(getId(object as object), path),
  );

  return { cards, key: name, things: [device] };
};

const getMiddle = (mapRoom: MapRoom, tracked: TrackedPlaces): Place => {
  const getMean = (axis: 0 | 1 | 2) =>
    (Math.min(...tracked.map((point) => point[axis])) +
      Math.max(...tracked.map((point) => point[axis]))) /
    2;
  const [x, y] = getPlace(mapRoom, { x: getMean(0), y: getMean(1) });

  return [x, y, getMean(2)];
};

const getPlaced = (name: RoomName, room: Room): PlacedElement[] => {
  const mapRoom = mapRooms[name];
  if (!mapRoom) return [];

  const tracked = (places as Partial<Record<RoomName, object>>)[name] ?? {};
  // by their places, e.g. the colors of a strip are all at the same one
  const elements = new Map<string, PlacedElement>();

  for (const [thing, value] of Object.entries(tracked)) {
    const element = getElement(room, thing);
    if (!element || value.length === 0) continue;

    const id = JSON.stringify(value);
    const other = elements.get(id);

    elements.set(id, {
      cards: [other?.cards ?? [], element.cards].flat(),
      key: other?.key ?? [name, element.key].join('.'),
      place: getMiddle(mapRoom, value),
      room: name,
      things: [other?.things ?? [], element.things].flat(),
    });
  }

  return Array.from(elements.values());
};

const getOpenings = (rooms: Map<RoomName, Room>): PlacedElement[] =>
  openings.flatMap(({ bottom, end, hinge, sensor, top }) => {
    if (!sensor) return [];

    const [room, name] = sensor;
    const thing = rooms.get(room)?.[name];
    if (!thing) return [];

    return {
      cards: [thing],
      key: [room, name].join('.'),
      place: [
        (hinge[0] + end[0]) / 2,
        (hinge[1] + end[1]) / 2,
        (bottom + top) / 2,
      ],
      room,
      things: [thing],
    };
  });

/** Everything which has a place on the map. */
export const elements$ = computed(() => {
  const rooms = new Map(
    (rooms$.value ?? []).map((room) => [room.$, room as unknown as Room]),
  );

  return [
    getOpenings(rooms),
    [...rooms].flatMap(([name, room]) => getPlaced(name, room)),
  ].flat();
});

/** Someone living here, only of them there is something to be told. */
export const getMember = (key: string): object | undefined => {
  const { mrpelz, tsia } = building$.value?.floorplanTracker.people ?? {};

  return { mrpelz, tsia }[key];
};

/** Something on the map or someone, by the `key`. */
export const findElement = (key: string): MapElement | undefined => {
  const member = getMember(key);

  return member
    ? { cards: [member], key, things: [member] }
    : elements$.value.find((element) => element.key === key);
};

type StateObject = Record<
  'main' | 'open' | 'power',
  { main?: object } | undefined
>;

/** What tells whether something is on or open, if there is such a thing. */
export const getSwitchState = (
  object: object,
): Parameters<typeof api.typedEmitter$>[0] => {
  const { main, open, power } = object as StateObject;

  return serialized((open ?? power)?.main ?? main) as Parameters<
    typeof api.typedEmitter$
  >[0];
};
