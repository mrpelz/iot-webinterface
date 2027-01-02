import { ensureKeys, isPlainObject } from '@mrpelz/misc-utils/oop';

import { getId } from '../api.js';
import { kitchenAdjacent$ } from '../i18n/mapping.js';
import { uniqueById } from '../util/array.js';
import { building$, rooms$, root$ } from './navigation.js';

/** What cards are sorted into, in the order it's shown. Also what it's called. */
const sections = [
  'people',
  'appliances',
  'security',
  'areas',
  'sensors',
  'lights',
  'scenes',
  'media',
  'climate',
  'automations',
  'timers',
  'motionSensors',
  'hallway',
  'miscellaneous',
] as const;

type Section = (typeof sections)[number];

/** By the kind of an object (`$`). */
const sectionsByKind: Record<string, Section> = {
  automatedInputLogic: 'automations',
  avr: 'media',
  brightness: 'sensors',
  dishwasher: 'appliances',
  door: 'security',
  dryer: 'appliances',
  humidity: 'sensors',
  infoscreen: 'media',
  offTimer: 'timers',
  pressure: 'sensors',
  projector: 'media',
  scene: 'scenes',
  sunElevation: 'sensors',
  temperature: 'sensors',
  trackedDoor: 'security',
  trackedRoom: 'security',
  trackedSubarea: 'areas',
  triggerElement: 'scenes',
  tvoc: 'sensors',
  washer: 'appliances',
  window: 'security',
};

/** By what something is for (`topic`), where its kind doesn't tell. */
const sectionsByTopic: Record<string, Section> = {
  heating: 'climate',
  lighting: 'lights',
  media: 'media',
  open: 'security',
};

// these are switched once and for all, not for the moment
const AUTOMATION_TOPICS = ['automation', 'notification'];

// What counts as motion in a room, or anywhere. All others are single sensors
// which that is made of.
const MOTION_NAMES = ['allMotion', 'motion'];

/** What comes first in a section: by name, or else by kind. */
const order = [
  'washer',
  'dryer',
  'dishwasher',
  'door',
  'allWindows',
  'window',
  'trackedDoor',
  'motion',
  'allMotion',
  'trackedRoom',
  'temperature',
  'humidity',
  'brightness',
  'tvoc',
  'pressure',
  'allLights',
  'outputGrouping',
  'ledGrouping',
  'output',
  'led',
  'scene',
];

type Thing = { $: string; inputs?: object[]; topic?: string };

/** Something there may be a card of, and its name in what it's a part of. */
type NamedThing = readonly [name: string, thing: Thing];

const getSection = ([name, { $, topic = '' }]: NamedThing): Section => {
  if (topic === 'motion') {
    return MOTION_NAMES.includes(name) ? 'security' : 'motionSensors';
  }
  if (AUTOMATION_TOPICS.includes(topic)) return 'automations';

  return sectionsByKind[$] ?? sectionsByTopic[topic] ?? 'miscellaneous';
};

const getRank = ([name, { $ }]: NamedThing) => {
  const rank = order.includes(name) ? order.indexOf(name) : order.indexOf($);

  return rank === -1 ? order.length : rank;
};

// the only window of a room doesn't need a group
const isNeeded = ([name, { inputs = [] }]: NamedThing) =>
  name !== 'allWindows' || inputs.length > 1;

/** What is right in an object, but not what's excluded from everything. */
const getThings = (object: object = {}): NamedThing[] =>
  Object.entries(object).filter(
    (entry): entry is [string, Thing] =>
      isPlainObject(entry[1]) &&
      '$' in entry[1] &&
      !(entry[1] as { $exclude?: boolean }).$exclude &&
      isNeeded(entry as [string, Thing]),
  );

/** Sorts things into sections, and brings those into their order. */
const sortThings = (things: NamedThing[]) => {
  const bySection = Map.groupBy(
    things.toSorted((a, b) => getRank(a) - getRank(b)),
    getSection,
  );

  return sections.map(
    (section) =>
      [
        section,
        uniqueById((bySection.get(section) ?? []).map(([, thing]) => thing)),
      ] as const,
  );
};

const getKitchenAdjacent = (): NamedThing[] => {
  const { firstFloor } = building$.value ?? {};
  if (!firstFloor) return [];

  const {
    kitchenAdjacentBright,
    kitchenAdjacentChillax,
    kitchenAdjacentLights,
  } = firstFloor;

  return getThings({
    kitchenAdjacentBright,
    kitchenAdjacentChillax,
    kitchenAdjacentLights,
  });
};

export type SectionObjects = (readonly [section: Section, objects: object[]])[];

/** All there are cards of in a room, `undefined` if there is no such room. */
export const getRoomSections = (name: string): SectionObjects | undefined => {
  const room = rooms$.value?.find(({ $ }) => $ === name);
  if (!room) return undefined;

  const { subareas } = ensureKeys(room, 'subareas');

  return sortThings([
    ...getThings(room),
    ...getThings(subareas),
    ...((kitchenAdjacent$ as readonly string[]).includes(name)
      ? getKitchenAdjacent()
      : []),
  ]);
};

/**
 * What matters everywhere at home. The hallway is included, as everybody passes
 * it. It has a section of its own, as its lights are called like all others.
 */
export const getGlobalSections = (): SectionObjects => {
  const { firstFloor, floorplanTracker } = building$.value ?? {};
  const { home, people } = floorplanTracker ?? {};
  const { dishwasher } = firstFloor?.kitchen ?? {};
  const { dryer, washer } = firstFloor?.storageRoom ?? {};

  const shared = sortThings([
    ...getThings(root$.value),
    ...getThings(building$.value),
    ...getKitchenAdjacent(),
    ...getThings({ dishwasher, dryer, washer }),
  ]);
  const entryDoorId = building$.value && getId(building$.value.entryDoor);

  const separate: Partial<Record<Section, object[]>> = {
    hallway: sortThings(
      // who is there is told by “People”
      getThings(firstFloor?.hallway).filter(([, { $ }]) => $ !== 'trackedRoom'),
    )
      .flatMap(([, objects]) => objects)
      .filter((object) => getId(object) !== entryDoorId),
    people: [home, people?.mrpelz, people?.tsia].filter(
      (object) => object !== undefined,
    ),
  };

  return shared.map(([section, objects]) => [
    section,
    separate[section] ?? objects,
  ]);
};
