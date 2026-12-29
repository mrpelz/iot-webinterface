#!/usr/bin/env node

/**
 * How the light of each lamp spreads in its room. That depends on the model and
 * on where the lamps are, so it's to be calculated again after `make place`
 * (`make bake_lamps`). The map adds up those which are on, by their color and
 * brightness.
 */

import { readFile, writeFile } from 'node:fs/promises';

import { fetchRooms, isNode } from './hierarchy.js';
import {
  close,
  collectLight,
  createReflector,
  encodeLight,
  forAxes,
  getCellsAround,
  getIndices,
  GLASS,
  grid,
  isInSight,
  toBuffer,
  toMeters,
  toWallCells,
  WALL,
} from './light-grid.js';

const RESULT = 'src/common/assets/floor-plan/lamps.bin';

const PAGES = '../src/app/views/pages/';
const ELEMENTS = new URL(`${PAGES}map-elements.json`, import.meta.url);
const ROOMS = new URL(`${PAGES}map-rooms.ts`, import.meta.url);
const OPENINGS = new URL(`${PAGES}map-openings.ts`, import.meta.url);

// how bright a lamp is, so the floor below one at the ceiling is well lit
const STRENGTH = 6;

const RAYS = 1024;
const REFLECTIONS = 5;

// in m: closer to a lamp, it doesn't get brighter
const LAMP_RADIUS = 0.3;
// what is this close to a lamp (in cells of the walls) isn't in its way, e.g. the
// ceiling it's at
const LAMP_REACH = 3;
// between the places a strip shines from
const STRIP_STEP = 0.2;
// how thick what closes a door or window is, to both sides
const LEAF_REACH = 0.1;

/** @typedef {import('./light-grid.js').Vector} Vector */

const { getPlace, mapRooms } = await import(ROOMS.href);
const { openings } = await import(OPENINGS.href);

// the light stays in its room, or gets out by the windows
for (const { bottom, end, hinge, kind, top } of openings) {
  close(
    [
      Math.min(hinge[0], end[0]) - LEAF_REACH,
      Math.min(hinge[1], end[1]) - LEAF_REACH,
      bottom,
    ],
    [
      Math.max(hinge[0], end[0]) + LEAF_REACH,
      Math.max(hinge[1], end[1]) + LEAF_REACH,
      top,
    ],
    kind === 'window' ? GLASS : WALL,
  );
}

/** All places a lamp shines from: its only one, or some along its strip. */
const getSources = (/** @type {Vector[]} */ points) =>
  points.flatMap((point, index) => {
    const next = points[index + 1] ?? point;
    const way = forAxes((axis) => next[axis] - point[axis]);
    const steps = Math.ceil(Math.hypot(...way) / STRIP_STEP);

    // where one part of a strip ends, the next one begins
    const count = index === points.length - 1 ? 1 : steps;

    return Array.from({ length: count }, (_, step) =>
      forAxes((axis) => point[axis] + (way[axis] * step) / (steps || 1)),
    );
  });

/** What gets from a lamp to a place without being reflected, both in cells. */
const getDirectRay = (
  /** @type {Vector} */ place,
  /** @type {Vector} */ source,
) => {
  const way = forAxes((axis) => toMeters(source[axis] - place[axis]));
  const distance = Math.hypot(...way) || 1;

  return {
    amount: isInSight(place, source, LAMP_REACH)
      ? STRENGTH / (4 * Math.PI * Math.max(distance, LAMP_RADIUS) ** 2)
      : 0,
    direction: forAxes((axis) => way[axis] / distance),
  };
};

/**
 * AREAS: rooms which are open to each other, so the light of all lamps in there
 * gets to the same cells.
 *
 * @typedef {{ bytes: Buffer, names: string[] }} Lamp
 */

const createArea = (
  /** @type {ReturnType<typeof getCellsAround>} */ cells,
) => ({
  cells,
  indices: getIndices(cells),
  /** @type {Lamp[]} */
  lamps: [],
  reflect: createReflector(cells, RAYS),
});

/** @type {ReturnType<typeof createArea>[]} */
const areas = [];

const bakeLamp = (
  /** @type {Vector[]} */ points,
  /** @type {string[]} */ names,
) => {
  const sources = getSources(points).map((source) => toWallCells(source));

  const cells = getCellsAround(sources);
  const [first = -1] = cells.keys();
  let area = areas.find((other) => other.cells.has(first));
  if (!area) {
    area = createArea(cells);
    areas.push(area);
  }

  const direct = collectLight(cells, (place) =>
    sources.map((source) => {
      const { amount, direction } = getDirectRay(place, source);

      return { amount: amount / sources.length, direction };
    }),
  );
  const light = area.reflect(direct, REFLECTIONS);

  area.lamps.push({ bytes: encodeLight(light, cells, area.indices), names });
};

/**
 * LAMPS: those which have a place. Several at the same one share their light,
 * e.g. the colors of a strip.
 */

/** @type {Record<string, Record<string, Vector[]>>} */
const elements = JSON.parse(await readFile(ELEMENTS, 'utf8'));
const rooms = await fetchRooms();

/** @type {Map<string, string[]>} */
const lamps = new Map();

for (const [room, things] of Object.entries(elements)) {
  for (const [name, tracked] of Object.entries(things)) {
    const thing = rooms[room]?.[name];
    if (!isNode(thing) || thing.topic !== 'lighting') continue;
    if (tracked.length === 0) continue;

    const points = tracked.map(([x, y, height]) => [
      ...getPlace(mapRooms[room], { x, y }),
      height,
    ]);
    const id = JSON.stringify(points);
    lamps.set(id, [...(lamps.get(id) ?? []), `${room}.${name}`]);
  }
}

for (const [points, names] of lamps) {
  process.stdout.write(`${names.join(', ')}\n`);
  bakeLamp(JSON.parse(points), names);
}

/**
 * RESULT: how long the index is (4 bytes) and the index, filled up to a multiple
 * of 4 bytes. Then for each area the indices of its cells, and those cells as lit
 * by each lamp in there. All of that takes 4 bytes per cell.
 */

const index = JSON.stringify({
  ...grid,
  areas: areas.map((area) => ({
    cells: area.indices.length,
    lamps: area.lamps.map(({ names }) => names),
  })),
});
const header = Buffer.from(index.padEnd(Math.ceil(index.length / 4) * 4));

const data = areas.flatMap((area) => [
  toBuffer(new Uint32Array(area.indices)),
  ...area.lamps.map(({ bytes }) => bytes),
]);

await writeFile(
  RESULT,
  Buffer.concat([toBuffer(new Uint32Array([header.length])), header, ...data]),
);
