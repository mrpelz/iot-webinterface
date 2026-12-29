#!/usr/bin/env node
/* eslint-disable no-await-in-loop -- one question after the other */

/**
 * Asks for where things are, one after the other, for the map (`make place`, or
 * `make place ROOM=office` for one room, also what has a place already). Each
 * answer is saved at once, so it can be ended at any time.
 *
 * Places are kept as the floorplan-tracker tells them (in m on the plan of the
 * floor), with their height above the floor. That is what can be measured, how it
 * is on the map follows from `map-rooms.ts`.
 */

import { readFile, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';

const ELEMENTS = new URL(
  '../src/app/views/pages/map-elements.json',
  import.meta.url,
);
const ROOMS = new URL('../src/app/views/pages/map-rooms.ts', import.meta.url);

const HELP = `
  6.42, 8.31 m 2.4      as copied from the tracker, then the height
  left 1.2 top 0.85 2.4 from the walls of the room, as seen on the plan (l r t b)
  … > …                 from one end to the other, e.g. of an LED strip
  =                     same as the last one, e.g. another color of a strip
  -                     not to be on the map
  office.floodlight     goes there, also to what has a place already
  Enter                 later (or keeps it)
  q                     ends
`;

/** What has a place by itself, by its \`$\`. */
const THINGS = [
  'avr',
  'dryer',
  'infoscreen',
  'led',
  'output',
  'projector',
  'washer',
];

/** Parts of a device, which only has one place for all of them. */
const PARTS = [
  'brightness',
  'button',
  'buttonPrimitive',
  'hmmdMotion',
  'humidity',
  'input',
  'motion',
  'pressure',
  'temperature',
  'tvoc',
];

/** Where things usually are, by their name. In m, may be left out then. */
const HEIGHTS = /** @type {const} */ ([
  [/ceiling/iu, 2.45],
  [/wallswitch/iu, 1.05],
]);

/** Outside of a room by more than that, a place is probably wrong. */
const TOLERANCE = 0.3;

/** @typedef {[x: number, y: number, height: number]} Place */
/** @typedef {{ max: number[], min: number[] }} Extent */
/** @typedef {Record<string, Record<string, Place[]>>} Elements */
/** @typedef {{ $?: string, $id?: string } & Record<string, unknown>} Node */

const { mapRooms } = await import(ROOMS.href);

/** @returns {node is Node} */
const isNode = (/** @type {unknown} */ node) =>
  typeof node === 'object' && node !== null && !Array.isArray(node);

/** All there is in a node, at any depth. */
const getNodes = (/** @type {unknown} */ node) => {
  if (!isNode(node)) return [];

  /** @type {Node[]} */
  const nodes = [
    node,
    ...Object.values(node).flatMap((child) => getNodes(child)),
  ];

  return nodes;
};

/** The names of all that needs a place in a room. */
const getNames = (/** @type {Node} */ room) => {
  const devices = Object.entries(isNode(room.devices) ? room.devices : {}).map(
    ([name, device]) => ({ name, nodes: getNodes(device) }),
  );

  const names = Object.entries(room).flatMap(([name, node]) => {
    if (!isNode(node) || !node.$) return [];
    if (THINGS.includes(node.$)) return name;
    if (!PARTS.includes(node.$)) return [];

    const device = devices.find(({ nodes }) =>
      nodes.some(({ $id }) => $id === node.$id),
    );
    // without one, it's calculated from others
    if (!device) return [];

    // a relay is somewhere else than what is connected to it
    const isRelay = device.nodes.some(({ $ = '' }) => THINGS.includes($));

    return isRelay ? name : device.name;
  });

  return [...new Set(names)];
};

/** Where a wall of a room is, `undefined` if it's none. */
const getWall = (
  /** @type {string} */ side,
  /** @type {Extent} */ {
    max: [right = 0, bottom = 0],
    min: [left = 0, top = 0],
  },
) =>
  ({
    b: { axis: 1, from: bottom, sign: -1 },
    l: { axis: 0, from: left, sign: 1 },
    r: { axis: 0, from: right, sign: -1 },
    t: { axis: 1, from: top, sign: 1 },
  })[side.charAt(0)];

/** A place as it was typed in, `undefined` if that can't be read. */
const parsePlace = (
  /** @type {string} */ text,
  /** @type {Extent} */ extent,
  /** @type {number | undefined} */ usualHeight,
) => {
  /** @type {(number | undefined)[]} */
  const point = [undefined, undefined];

  // what is measured from a wall, the rest are just numbers
  const rest = text.replaceAll(
    /\b(?<side>left|right|top|bottom|[lrtb])\s*(?<distance>\d*\.?\d+)/giu,
    (_, /** @type {string} */ side, /** @type {string} */ distance) => {
      const wall = getWall(side.toLowerCase(), extent);
      if (wall) point[wall.axis] = wall.from + wall.sign * Number(distance);

      return '';
    },
  );
  const numbers = Array.from(rest.matchAll(/-?\d*\.?\d+/gu), Number);

  const isFromWalls = rest !== text;
  const [x, y] = isFromWalls ? point : numbers.splice(0, 2);
  const [height = usualHeight, ...others] = numbers;

  if (x === undefined || y === undefined || height === undefined) {
    return undefined;
  }
  if (others.length > 0) return undefined;

  return /** @type {Place} */ (
    [x, y, height].map((value) => Math.round(value * 100) / 100)
  );
};

const isIn = (
  /** @type {Place} */ [x, y],
  /** @type {Extent} */ {
    max: [right = 0, bottom = 0],
    min: [left = 0, top = 0],
  },
) =>
  x > left - TOLERANCE &&
  x < right + TOLERANCE &&
  y > top - TOLERANCE &&
  y < bottom + TOLERANCE;

/**
 * DATA
 */

/** @type {Elements} */
const elements = JSON.parse(await readFile(ELEMENTS, 'utf8').catch(() => '{}'));

// one line for each, in a fixed order
const save = () => {
  const rooms = Object.entries(elements).toSorted(([a], [b]) =>
    a.localeCompare(b),
  );
  const lines = rooms.map(([room, places]) => {
    const entries = Object.entries(places)
      .toSorted(([a], [b]) => a.localeCompare(b))
      .map(([name, value]) => `    "${name}": ${JSON.stringify(value)}`);

    return `  "${room}": {\n${entries.join(',\n')}\n  }`;
  });

  return writeFile(ELEMENTS, `{\n${lines.join(',\n')}\n}\n`);
};

const url = new URL('/api/hierarchy', process.env.API_PROXY);
const response = await fetch(url);
if (!response.ok) throw new Error(`${url.href}: ${response.status}`);

const all = getNodes(await response.json()).flatMap((node) =>
  node.$ && node.$ in mapRooms && node.devices
    ? getNames(node).map((name) => ({ name, room: String(node.$) }))
    : [],
);

const onlyRoom = process.argv[2];
if (onlyRoom && !(onlyRoom in mapRooms)) {
  throw new Error(`${onlyRoom} is none of ${Object.keys(mapRooms).join(', ')}`);
}

const getPlaces = (/** @type {{ name: string, room: string }} */ element) =>
  elements[element.room]?.[element.name];

const queue = all.filter((element) =>
  onlyRoom ? element.room === onlyRoom : !getPlaces(element),
);

/**
 * QUESTIONS
 */

const print = (/** @type {string} */ text) => process.stdout.write(`${text}\n`);

const terminal = createInterface({
  completer: (line) => {
    const paths = all.map(({ name, room }) => `${room}.${name}`);

    return [paths.filter((path) => path.startsWith(line)), line];
  },
  input: process.stdin,
  output: process.stdout,
});

const showPlaces = (/** @type {Place[] | undefined} */ places) => {
  if (!places) return '';
  if (places.length === 0) return 'not on the map';

  return places.map(([x, y, height]) => `${x}, ${y} m ${height}`).join(' > ');
};

/** @type {Place[] | undefined} */
let lastPlaces;

const savePlaces = async (
  /** @type {{ name: string, room: string }} */ { name, room },
  /** @type {Place[]} */ places,
) => {
  elements[room] = { ...elements[room], [name]: places };
  lastPlaces = places;

  await save();
  print(`  ${showPlaces(places)}`);
};

/** Asks until there is an answer, `false` if it was to end. */
const ask = async (/** @type {{ name: string, room: string }} */ element) => {
  const { name, room } = element;
  /** @type {Extent} */
  const extent = mapRooms[room].tracked;
  const [, usualHeight] = HEIGHTS.find(([pattern]) => pattern.test(name)) ?? [];

  const before = showPlaces(getPlaces(element));
  const height = usualHeight ? ` (height ${usualHeight})` : '';
  const question = `${room}.${name}${height}${before && ` [${before}]`}: `;

  for (;;) {
    const answer = await terminal.question(question);
    const text = answer.trim();

    if (text === '') return true;
    if (text === 'q') return false;
    if (text === '?') {
      print(HELP);
      continue;
    }

    if (text === '=' && lastPlaces) {
      await savePlaces(element, lastPlaces);

      return true;
    }

    const other = all.find((next) => `${next.room}.${next.name}` === text);
    if (other) {
      queue.unshift(other, element);

      return true;
    }

    const parts = text === '-' ? [] : text.split('>');
    const places = parts
      .map((part) => parsePlace(part, extent, usualHeight))
      .filter((place) => place !== undefined);

    if (places.length < parts.length) {
      print('  Not understood, or without a height. ? for help.');
      continue;
    }
    if (places.some((place) => !isIn(place, extent))) {
      const sure = await terminal.question(
        `  ${showPlaces(places)} is outside of the room. Sure? (y) `,
      );
      if (sure.trim() !== 'y') continue;
    }

    await savePlaces(element, places);

    return true;
  }
};

const count = all.filter((element) => getPlaces(element)).length;
print(`${count} of ${all.length} have a place. ? for help, q to end.`);

let lastRoom;
while (queue.length > 0) {
  const element = queue.shift();
  if (!element) break;

  if (element.room !== lastRoom) {
    const { max, min } = mapRooms[element.room].tracked;
    const size = [0, 1].map((axis) => (max[axis] - min[axis]).toFixed(2));
    print(`\n${element.room}, ${size.join(' × ')} m`);
  }
  lastRoom = element.room;

  if (!(await ask(element))) break;
}

terminal.close();
