#!/usr/bin/env node

/**
 * How much light of the sky gets to each place in the flat: through its windows,
 * and from there on from wall to wall. That only depends on the model, so it's
 * calculated once (`make bake_light`) and looked up by the map.
 *
 * From each cell of a grid, rays go in all directions. Those which get out find
 * the sky, the others the light which the wall they hit reflects: that is what
 * was found near it in the round before, so each round is one more reflection.
 * A cell stores how much light there is, and where most of it comes from.
 */

import { readFile, writeFile } from 'node:fs/promises';

const MODEL = 'src/common/assets/floor-plan/floor-plan_with_ceilings.stl';
const RESULT = 'src/common/assets/floor-plan/daylight.bin';

// more for the sky, as the windows are small
const SKY_RAYS = 2048;
const WALL_RAYS = 256;
const REFLECTIONS = 6;
// how much light a wall reflects
const WALL_ALBEDO = 0.8;
// the ground outside and other houses, compared to the sky
const GROUND_LIGHT = 0.35;

// in m: of the grid with the walls, and of the one with the light
const WALL_CELL = 0.05;
const LIGHT_CELL = 0.2;

// around the model
const MARGIN = 0.4;

// it's always closed, and there is no sky behind it
const ENTRY_DOOR = {
  max: /** @type {const} */ ([4.71, 0.3, 2.16]),
  min: /** @type {const} */ ([3.72, 0.07, 0]),
};

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** @typedef {[x: number, y: number, z: number]} Vector */

/** @typedef {[a: Vector, b: Vector, c: Vector]} Triangle */

/**
 * The same for x, y and z.
 *
 * @template T
 * @param {(axis: 0 | 1 | 2) => T} get
 * @returns {[x: T, y: T, z: T]}
 */
const forAxes = (get) => [get(0), get(1), get(2)];

/** All triangles, by their corners. */
const readSTL = async (/** @type {string} */ path) => {
  const file = await readFile(path);
  const count = file.readUInt32LE(80);

  return Array.from({ length: count }, (_, index) => {
    // the first corner: after the header, and one of each (they take 50 bytes)
    const start = 84 + index * 50 + 12;
    const getCorner = (/** @type {number} */ corner) =>
      forAxes((axis) => file.readFloatLE(start + corner * 12 + axis * 4));

    return /** @type {Triangle} */ ([getCorner(0), getCorner(1), getCorner(2)]);
  });
};

const triangles = await readSTL(MODEL);
const corners = triangles.flat();

const min = forAxes((axis) => Math.min(...corners.map((point) => point[axis])));
const max = forAxes((axis) => Math.max(...corners.map((point) => point[axis])));
const origin = forAxes((axis) => min[axis] - MARGIN);
const [originX, originY, originZ] = origin;

/** How many cells there are along each axis. */
const getSize = (/** @type {number} */ cell) =>
  forAxes((axis) => Math.ceil((max[axis] - min[axis] + 2 * MARGIN) / cell));

/**
 * WALLS: each cell is either in a wall or not. Going up from the ground, each
 * surface of the model is where a wall begins or ends.
 */

const [sizeX, sizeY, sizeZ] = getSize(WALL_CELL);
const isWall = new Uint8Array(sizeX * sizeY * sizeZ);

const getWallIndex = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) => x + sizeX * (y + sizeY * z);

const toCell = (/** @type {number} */ value, /** @type {number} */ from) =>
  Math.floor((value - from) / WALL_CELL);

for (const [a, b, c] of triangles) {
  const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  // seen from above, there is nothing of it
  if (Math.abs(area) < 1e-9) continue;

  const xs = [a, b, c].map(([x]) => toCell(x, originX));
  const ys = [a, b, c].map(([, y]) => toCell(y, originY));

  for (let ix = Math.min(...xs); ix <= Math.max(...xs); ix += 1) {
    for (let iy = Math.min(...ys); iy <= Math.max(...ys); iy += 1) {
      // not quite in the middle, so never on the edge between two triangles
      const x = originX + (ix + 0.5001) * WALL_CELL;
      const y = originY + (iy + 0.5003) * WALL_CELL;

      // how close it is to `b` and `c`, all are positive within the triangle
      const u =
        ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / area;
      const v =
        ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / area;
      if (u < 0 || v < 0 || u + v > 1) continue;

      const height = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]);
      const from = Math.round((height - originZ) / WALL_CELL);
      for (let iz = from; iz < sizeZ; iz += 1) {
        const index = getWallIndex(ix, iy, iz);
        isWall[index] = isWall[index] ? 0 : 1;
      }
    }
  }
}

const doorMin = forAxes((axis) => toCell(ENTRY_DOOR.min[axis], origin[axis]));
const doorMax = forAxes((axis) => toCell(ENTRY_DOOR.max[axis], origin[axis]));
for (let x = doorMin[0]; x <= doorMax[0]; x += 1) {
  for (let y = doorMin[1]; y <= doorMax[1]; y += 1) {
    for (let z = doorMin[2]; z <= doorMax[2]; z += 1) {
      isWall[getWallIndex(x, y, z)] = 1;
    }
  }
}

/**
 * LIGHT
 */

// a cell of this grid is that many of the walls' wide
const RATIO = LIGHT_CELL / WALL_CELL;

const [lightX, lightY, lightZ] = getSize(LIGHT_CELL);

// for each cell: from which direction light comes (3 values), and how much
let light = new Float32Array(4 * lightX * lightY * lightZ);

/** The index of a cell with light, of a place given in cells of the walls. */
const getLightIndex = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) =>
  4 *
  (Math.floor(x / RATIO) +
    lightX * (Math.floor(y / RATIO) + lightY * Math.floor(z / RATIO)));

/** From which direction light comes there, and how much. */
const getCell = (/** @type {number} */ index) =>
  /** @type {const} */ ([
    light[index] ?? 0,
    light[index + 1] ?? 0,
    light[index + 2] ?? 0,
    light[index + 3] ?? 0,
  ]);

/** The sky, or below the horizon the ground. */
const getSkyLight = (/** @type {number} */ z) =>
  GROUND_LIGHT + (1 - GROUND_LIGHT) * Math.min(1, Math.max(0, 3 * z));

/**
 * What gets to a place from a direction: from the sky if there is no wall in the
 * way, otherwise what that reflects. (With `light` as a sum over all directions,
 * a surface gets the light around it, and twice of what comes from its front.)
 */
const getLight = (
  /** @type {Vector} */ [startX, startY, startZ],
  /** @type {Vector} */ [directionX, directionY, directionZ],
  /** @type {boolean} */ isFromSky,
) => {
  // from one cell to the next
  const step =
    1 /
    Math.max(Math.abs(directionX), Math.abs(directionY), Math.abs(directionZ));
  let [x, y, z] = [startX, startY, startZ];

  for (;;) {
    x += directionX * step;
    y += directionY * step;
    z += directionZ * step;
    if (x < 0 || y < 0 || z < 0 || x >= sizeX || y >= sizeY || z >= sizeZ) {
      return isFromSky ? getSkyLight(directionZ) : 0;
    }

    if (isWall[getWallIndex(Math.floor(x), Math.floor(y), Math.floor(z))]) {
      break;
    }
  }

  // where the wall faces: to the cell it came from
  const backX = Math.floor(x - directionX * step) - Math.floor(x);
  const backY = Math.floor(y - directionY * step) - Math.floor(y);
  const backZ = Math.floor(z - directionZ * step) - Math.floor(z);
  const length = Math.hypot(backX, backY, backZ);
  const [normalX, normalY, normalZ] = [
    backX / length,
    backY / length,
    backZ / length,
  ];

  // a bit in front of it
  const index = getLightIndex(
    x + normalX * RATIO,
    y + normalY * RATIO,
    z + normalZ * RATIO,
  );

  const [lightFromX, lightFromY, lightFromZ, amount] = getCell(index);
  const front =
    lightFromX * normalX + lightFromY * normalY + lightFromZ * normalZ;

  return WALL_ALBEDO * Math.max(0, amount + 2 * front);
};

/**
 * All directions, evenly spread on a spiral from one pole to the other. For each
 * place, they start somewhere else, so there are no patterns.
 */
const getDirections = (/** @type {number} */ count) => {
  const start = Math.random();
  const turn = 2 * Math.PI * Math.random();

  return Array.from({ length: count }, (_, index) => {
    const z = 1 - (2 * (index + start)) / count;
    const angle = turn + index * GOLDEN_ANGLE;
    const radius = Math.sqrt(1 - z * z);

    return /** @type {Vector} */ ([
      radius * Math.cos(angle),
      radius * Math.sin(angle),
      z,
    ]);
  });
};

/** The middle of each cell which isn't in a wall, in cells of the walls. */
const places = Array.from({ length: light.length / 4 }, (_, index) => {
  const x = ((index % lightX) + 0.5) * RATIO;
  const y = ((Math.floor(index / lightX) % lightY) + 0.5) * RATIO;
  const z = (Math.floor(index / (lightX * lightY)) + 0.5) * RATIO;

  return isWall[getWallIndex(Math.floor(x), Math.floor(y), Math.floor(z))]
    ? undefined
    : /** @type {Vector} */ ([x, y, z]);
});

/** What gets to all places: from the sky, or from what the walls reflect. */
const collectLight = (
  /** @type {number} */ rays,
  /** @type {boolean} */ isFromSky,
) => {
  const next = new Float32Array(light.length);

  for (const [index, place] of places.entries()) {
    if (!place) continue;

    let [sumX, sumY, sumZ, sum] = [0, 0, 0, 0];
    for (const direction of getDirections(rays)) {
      const [x, y, z] = direction;
      const amount = getLight(place, direction, isFromSky) / rays;

      sumX += x * amount;
      sumY += y * amount;
      sumZ += z * amount;
      sum += amount;
    }
    next.set([sumX, sumY, sumZ, sum], 4 * index);
  }

  return next;
};

// at first, there is nothing yet to be reflected
const skyLight = collectLight(SKY_RAYS, true);
light = skyLight;

for (let reflection = 1; reflection <= REFLECTIONS; reflection += 1) {
  const reflected = collectLight(WALL_RAYS, false);
  light = skyLight.map((value, index) => value + (reflected[index] ?? 0));
}

/**
 * RESULT: where the grid is and how large (7 numbers), then 4 bytes per cell. The
 * direction is relative to the amount, of which the square root is stored: like
 * that, there are enough steps for what's dark.
 */

// The map looks between cells, so also into those in walls. They get the darkest
// light around them: what's on the other side may be outside.
const getDarkestNear = (/** @type {number} */ index) => {
  /** @type {ReturnType<typeof getCell> | undefined} */
  let darkest;

  for (const x of [-1, 0, 1]) {
    for (const y of [-lightX, 0, lightX]) {
      for (const z of [-lightX * lightY, 0, lightX * lightY]) {
        const near = index + x + y + z;
        if (!places[near]) continue;

        const cell = getCell(4 * near);
        if (!darkest || cell[3] < darkest[3]) darkest = cell;
      }
    }
  }

  return darkest;
};

const cells = places.flatMap((place, index) => {
  const [x, y, z, amount] = (place
    ? getCell(4 * index)
    : getDarkestNear(index)) ?? [0, 0, 0, 0];

  return [
    ...[x, y, z].map((value) => 127.5 + (127.5 * value) / (amount || 1)),
    255 * Math.sqrt(Math.min(1, amount)),
  ].map((value) => Math.round(value));
});

const header = new Float32Array([
  ...origin,
  LIGHT_CELL,
  lightX,
  lightY,
  lightZ,
]);

await writeFile(
  RESULT,
  Buffer.concat([
    Buffer.from(header.buffer, header.byteOffset, header.byteLength),
    Buffer.from(cells),
  ]),
);
