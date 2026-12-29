#!/usr/bin/env node

/**
 * Adds what is outside to the models of the flat (`make add_outside`): the floor
 * of the terrace and the balcony, and what is around them. For the measures, see
 * `map-outside.ts`. The glass itself isn't in there, only its frame.
 *
 * What was added before is replaced: it's marked by the 2 bytes each triangle in
 * an STL file has for whatever one likes.
 */

import { readFile, writeFile } from 'node:fs/promises';

const FOLDER = 'src/common/assets/floor-plan/';

// The one with ceilings is only for the light: bars and frames are too fine for
// shadows.
const MODELS = /** @type {const} */ ([
  { hasBars: true, name: 'floor-plan_no_ceilings.stl' },
  { hasBars: false, name: 'floor-plan_with_ceilings.stl' },
]);

const HEADER_SIZE = 84;
const TRIANGLE_SIZE = 50;
const MARK = 1;

const OUTSIDE = new URL(
  '../src/app/views/pages/map-outside.ts',
  import.meta.url,
);

const FLOOR_THICKNESS = 0.15;

const RAILING = {
  /** From the middle of one bar to the next, and which of them is a post. */
  distance: 0.12,
  post: 16,
  /** Of the rails above and below, and of a bar. */
  size: { bar: 0.02, rail: 0.05 },
};

const { balcony, terrace } = await import(OUTSIDE.href);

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

/** Two rails with bars in between, along `y`. Some go down to the floor. */
const createRailing = (/** @type {boolean} */ hasBars) => {
  const {
    distance,
    post,
    size: { bar, rail },
  } = RAILING;
  const { floor, railing, screen } = terrace;
  const { middle: x } = railing;
  const [front, back] = screen.ends;
  const bottom = floor + railing.bottom;
  const top = floor + railing.top;

  const createRail = (/** @type {number} */ z) =>
    createBox([x - rail / 2, front, z], [x + rail / 2, back, z + rail]);

  const count = Math.round((back - front) / distance);
  const bars = Array.from({ length: count + 1 }, (_, index) => {
    const y = front + ((back - front) * index) / count;
    const isPost = index % post === 0 || index === count;
    const half = isPost ? bar : bar / 2;

    return createBox(
      [x - half, y - half, isPost ? floor : bottom + rail],
      [x + half, y + half, top - rail],
    );
  });

  return [
    createRail(bottom),
    createRail(top - rail),
    hasBars ? bars.flat() : [],
  ].flat();
};

/** Around the glass at one end of the terrace. */
const createScreenFrame = (/** @type {number} */ y) => {
  const { floor, railing, screen } = terrace;
  const { frame, gap, top } = screen;
  const end = railing.middle + gap;

  const createPart = (
    /** @type {[from: number, to: number]} */ [x1, x2],
    /** @type {[from: number, to: number]} */ [z1, z2],
  ) => createBox([x1, y - frame / 2, z1], [x2, y + frame / 2, z2]);

  return [
    createPart([end, end + frame], [floor, top]),
    createPart([-frame, 0], [floor, top]),
    createPart([end + frame, -frame], [floor, floor + frame]),
    createPart([end + frame, -frame], [top - frame, top]),
  ].flat();
};

const createFloor = (/** @type {typeof balcony | typeof terrace} */ place) => {
  const { floor, max, min } = place;

  return createBox(
    [min[0], min[1], floor - FLOOR_THICKNESS],
    [max[0], max[1], floor],
  );
};

const createOutside = (/** @type {boolean} */ hasBars) =>
  [
    createFloor(terrace),
    createRailing(hasBars),
    hasBars
      ? terrace.screen.ends.flatMap((/** @type {number} */ y) =>
          createScreenFrame(y),
        )
      : [],
    createFloor(balcony),
    createBox(
      [balcony.step.min[0], balcony.step.min[1], balcony.floor],
      [balcony.step.max[0], balcony.step.max[1], 0],
    ),
    // the wall of the balcony, on its floor
    createBox(
      [balcony.max[0] - balcony.wall.depth, balcony.min[1], balcony.floor],
      [balcony.max[0], balcony.max[1], balcony.floor + balcony.wall.height],
    ),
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
