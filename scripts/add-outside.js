#!/usr/bin/env node

/**
 * Adds what is outside to the models of the flat (`make add_outside`): the floor
 * and the railing of the terrace and the balcony. Measures are from the plan of
 * the flat, in m, in the same coordinates as the model. The heights are guessed.
 *
 * What was added before is replaced: it's marked by the 2 bytes each triangle in
 * an STL file has for whatever one likes.
 */

import { readFile, writeFile } from 'node:fs/promises';

const FOLDER = 'src/common/assets/floor-plan/';

// The one with ceilings is only for the light: bars are too fine for shadows.
const MODELS = /** @type {const} */ ([
  { hasBars: true, name: 'floor-plan_no_ceilings.stl' },
  { hasBars: false, name: 'floor-plan_with_ceilings.stl' },
]);

const HEADER_SIZE = 84;
const TRIANGLE_SIZE = 50;
const MARK = 1;

// a bit lower than inside
const FLOOR = { bottom: -0.15, top: -0.02 };

const RAILING = {
  /** From the middle of one bar to the next. */
  distance: 0.12,
  height: 1,
  /** Of the rails above and below, and of a bar. */
  size: { bar: 0.02, rail: 0.05 },
};

/** @typedef {[x: number, y: number, z: number]} Vector */

/** Two triangles for each side, seen counterclockwise from outside. */
const createSide = (
  /** @type {Vector} */ normal,
  /** @type {[a: Vector, b: Vector, c: Vector, d: Vector]} */ [a, b, c, d],
) => [
  [normal, a, b, c],
  [normal, a, c, d],
];

/** From one corner to the opposite one, as triangles. */
const createBox = (
  /** @type {Vector} */ [x1, y1, z1],
  /** @type {Vector} */ [x2, y2, z2],
) =>
  [
    // prettier-ignore
    createSide([0, 0, -1], [[x1, y1, z1], [x1, y2, z1], [x2, y2, z1], [x2, y1, z1]]),
    // prettier-ignore
    createSide([0, 0, 1], [[x1, y1, z2], [x2, y1, z2], [x2, y2, z2], [x1, y2, z2]]),
    // prettier-ignore
    createSide([0, -1, 0], [[x1, y1, z1], [x2, y1, z1], [x2, y1, z2], [x1, y1, z2]]),
    // prettier-ignore
    createSide([0, 1, 0], [[x1, y2, z1], [x1, y2, z2], [x2, y2, z2], [x2, y2, z1]]),
    // prettier-ignore
    createSide([-1, 0, 0], [[x1, y1, z1], [x1, y1, z2], [x1, y2, z2], [x1, y2, z1]]),
    // prettier-ignore
    createSide([1, 0, 0], [[x2, y1, z1], [x2, y2, z1], [x2, y2, z2], [x2, y1, z2]]),
  ].flat();

/** Two rails with bars in between, along `x` or `y`. */
const createRailing = (
  /** @type {boolean} */ hasBars,
  /** @type {[x: number, y: number]} */ [x1, y1],
  /** @type {[x: number, y: number]} */ [x2, y2],
) => {
  const {
    distance,
    height,
    size: { bar, rail },
  } = RAILING;

  const createRail = (/** @type {number} */ z) =>
    createBox(
      [x1 - rail / 2, y1 - rail / 2, z],
      [x2 + rail / 2, y2 + rail / 2, z + rail],
    );

  const length = Math.hypot(x2 - x1, y2 - y1);
  const count = Math.round(length / distance);
  const bars = Array.from({ length: count + 1 }, (_, index) => {
    const x = x1 + ((x2 - x1) * index) / count;
    const y = y1 + ((y2 - y1) * index) / count;

    return createBox(
      [x - bar / 2, y - bar / 2, 0.08 + rail],
      [x + bar / 2, y + bar / 2, height - rail],
    );
  });

  return [
    createRail(0.08),
    createRail(height - rail),
    hasBars ? bars.flat() : [],
  ].flat();
};

const createOutside = (/** @type {boolean} */ hasBars) =>
  [
    // the terrace, along all windows to the front
    createBox([-2.39, 0.35, FLOOR.bottom], [0, 13.57, FLOOR.top]),
    createRailing(hasBars, [-2.355, 0.385], [-2.355, 13.53]),
    createRailing(hasBars, [-2.355, 0.385], [-0.03, 0.385]),
    createRailing(hasBars, [-2.355, 13.53], [-0.03, 13.53]),
    // the balcony, between the walls which are in the model already
    createBox([12.79, 9.37, FLOOR.bottom], [14.43, 13.45, FLOOR.top]),
    createRailing(hasBars, [14.4, 9.4], [14.4, 13.41]),
  ]
    .flat()
    .map((vectors) => {
      const bytes = Buffer.alloc(TRIANGLE_SIZE);
      for (const [index, value] of vectors.flat().entries()) {
        bytes.writeFloatLE(value, 4 * index);
      }
      bytes.writeUInt16LE(MARK, TRIANGLE_SIZE - 2);

      return bytes;
    });

for (const { hasBars, name } of MODELS) {
  const added = createOutside(hasBars);
  // eslint-disable-next-line no-await-in-loop -- there are just two
  const file = await readFile(FOLDER + name);

  const original = Array.from(
    { length: (file.length - HEADER_SIZE) / TRIANGLE_SIZE },
    (_, index) => {
      const start = HEADER_SIZE + index * TRIANGLE_SIZE;

      return file.subarray(start, start + TRIANGLE_SIZE);
    },
  ).filter((bytes) => bytes.readUInt16LE(TRIANGLE_SIZE - 2) !== MARK);

  const header = Buffer.from(file.subarray(0, HEADER_SIZE));
  header.writeUInt32LE(original.length + added.length, HEADER_SIZE - 4);

  // eslint-disable-next-line no-await-in-loop -- there are just two
  await writeFile(
    FOLDER + name,
    Buffer.concat([header, ...original, ...added]),
  );
}
