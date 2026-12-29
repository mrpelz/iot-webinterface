/* eslint-disable @typescript-eslint/explicit-module-boundary-types -- they are typed by comments */

/**
 * The flat as a grid, to calculate how light spreads in there. It's used for the
 * light of the sky (`bake-light.js`) and of the lamps (`bake-lamps.js`).
 *
 * From each cell of the grid, rays go in all directions. Each finds a source of
 * light, or the light which the wall it hits reflects: that is what was found
 * near it in the round before, so each round is one more reflection. A cell
 * stores how much light there is, and where most of it comes from.
 */

import { readFile } from 'node:fs/promises';

const MODEL = 'src/common/assets/floor-plan/floor-plan_with_ceilings.stl';

// how much light a wall reflects
const WALL_ALBEDO = 0.8;

// in m: of the grid with the walls, and of the one with the light
const WALL_CELL = 0.05;
const LIGHT_CELL = 0.2;

// around the model
const MARGIN = 0.4;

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
export const forAxes = (get) => [get(0), get(1), get(2)];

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
/** 0 for none, `WALL` or `GLASS`. */
const walls = new Uint8Array(sizeX * sizeY * sizeZ);

export const WALL = 1;
// keeps light from getting further, but doesn't reflect it
export const GLASS = 2;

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
        walls[index] = walls[index] ? 0 : WALL;
      }
    }
  }
}

/** Closes what is open in the model, e.g. a door. */
export const close = (
  /** @type {Vector} */ from,
  /** @type {Vector} */ to,
  /** @type {number} */ kind,
) => {
  const first = forAxes((axis) => toCell(from[axis], origin[axis]));
  const last = forAxes((axis) => toCell(to[axis], origin[axis]));

  for (let x = first[0]; x <= last[0]; x += 1) {
    for (let y = first[1]; y <= last[1]; y += 1) {
      for (let z = first[2]; z <= last[2]; z += 1) {
        walls[getWallIndex(x, y, z)] = kind;
      }
    }
  }
};

/** What is at a place, given in cells of the walls. `undefined` is outside. */
const getWall = (/** @type {Vector} */ [x, y, z]) =>
  x < 0 || y < 0 || z < 0 || x >= sizeX || y >= sizeY || z >= sizeZ
    ? undefined
    : walls[getWallIndex(Math.floor(x), Math.floor(y), Math.floor(z))];

/**
 * LIGHT
 */

/** @type {Vector[]} */
const NEIGHBORS = [
  [0, 0, 1],
  [0, 0, -1],
  [0, 1, 0],
  [0, -1, 0],
  [1, 0, 0],
  [-1, 0, 0],
];

// a cell of this grid is that many of the walls' wide
const RATIO = LIGHT_CELL / WALL_CELL;

const [lightX, lightY, lightZ] = getSize(LIGHT_CELL);

/** Where the grid with the light is in the model, and how large. */
export const grid = {
  cell: LIGHT_CELL,
  origin,
  size: /** @type {Vector} */ ([lightX, lightY, lightZ]),
};

/**
 * For each cell of the grid: from which direction light comes (3 values), and how
 * much. (As a sum over all directions: a surface gets the light around it, and
 * twice of what comes from its front.)
 *
 * @typedef {Float32Array} Light
 */

/** Which cells of the grid light is calculated for, and where they are. */
/** @typedef {Map<number, Vector>} Cells */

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
const getCell = (/** @type {Light} */ light, /** @type {number} */ index) =>
  /** @type {const} */ ([
    light[index] ?? 0,
    light[index + 1] ?? 0,
    light[index + 2] ?? 0,
    light[index + 3] ?? 0,
  ]);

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

/**
 * Goes from a place into a direction, up to a wall. That is told with what faces
 * the place it came from. Without a wall, it's `undefined`.
 *
 * @returns {{ kind: number, normal: Vector, place: Vector } | undefined}
 */
const castRay = (
  /** @type {Vector} */ [startX, startY, startZ],
  /** @type {Vector} */ [directionX, directionY, directionZ],
) => {
  // from one cell to the next
  const step =
    1 /
    Math.max(Math.abs(directionX), Math.abs(directionY), Math.abs(directionZ));
  let [x, y, z] = [startX, startY, startZ];
  /** @type {number | undefined} */
  let kind = 0;

  while (kind === 0) {
    x += directionX * step;
    y += directionY * step;
    z += directionZ * step;
    kind = getWall([x, y, z]);
  }
  if (kind === undefined) return undefined;

  // to the cell it came from
  const backX = Math.floor(x - directionX * step) - Math.floor(x);
  const backY = Math.floor(y - directionY * step) - Math.floor(y);
  const backZ = Math.floor(z - directionZ * step) - Math.floor(z);
  const length = Math.hypot(backX, backY, backZ);

  return {
    kind,
    normal: [backX / length, backY / length, backZ / length],
    place: [x, y, z],
  };
};

/** Whether there is nothing between two places, but for the last `reach` cells. */
export const isInSight = (
  /** @type {Vector} */ from,
  /** @type {Vector} */ to,
  /** @type {number} */ reach,
) => {
  const way = forAxes((axis) => to[axis] - from[axis]);
  const steps = Math.ceil(Math.hypot(...way));

  for (let step = 1; step < steps - reach; step += 1) {
    if (getWall(forAxes((axis) => from[axis] + (way[axis] * step) / steps))) {
      return false;
    }
  }

  return true;
};

/** From m in the model to cells of the walls. */
export const toWallCells = (/** @type {Vector} */ place) =>
  forAxes((axis) => (place[axis] - origin[axis]) / WALL_CELL);

/** From cells of the walls to m. */
export const toMeters = (/** @type {number} */ cells) => cells * WALL_CELL;

/** The middle of a cell with light, in cells of the walls. */
const getMiddle = (/** @type {number} */ index) =>
  /** @type {Vector} */ ([
    ((index % lightX) + 0.5) * RATIO,
    ((Math.floor(index / lightX) % lightY) + 0.5) * RATIO,
    (Math.floor(index / (lightX * lightY)) + 0.5) * RATIO,
  ]);

/** All which aren't in a wall. */
export const getAllCells = () => {
  /** @type {Cells} */
  const cells = new Map();

  for (let index = 0; index < lightX * lightY * lightZ; index += 1) {
    const middle = getMiddle(index);
    if (!getWall(middle)) cells.set(index, middle);
  }

  return cells;
};

// how far a place may be in a wall, in cells
const NEAR = 4;

/** The place itself, or what is next to it if that is in a wall. */
const getFreePlace = (/** @type {Vector} */ place) => {
  for (let distance = 0; distance <= NEAR; distance += 1) {
    for (const direction of NEIGHBORS) {
      const next = forAxes((axis) => place[axis] + direction[axis] * distance);
      if (getWall(next) === 0) return next;
    }
  }

  return undefined;
};

/** All which can be reached from some places, without going through a wall. */
export const getCellsAround = (/** @type {Vector[]} */ places) => {
  /** @type {Cells} */
  const cells = new Map();
  const isKnown = new Uint8Array(walls.length);

  const queue = places
    .map((place) => getFreePlace(place))
    .filter((place) => place !== undefined)
    .map((place) => forAxes((axis) => Math.floor(place[axis])));

  for (let place = queue.pop(); place; place = queue.pop()) {
    const [x, y, z] = place;
    const index = getWallIndex(x, y, z);
    if (isKnown[index]) continue;
    isKnown[index] = 1;

    const lightIndex = getLightIndex(x, y, z) / 4;
    const middle = getMiddle(lightIndex);
    if (middle.every((value, axis) => Math.floor(value) === place[axis])) {
      cells.set(lightIndex, middle);
    }

    for (const direction of NEIGHBORS) {
      const next = forAxes((axis) => place[axis] + direction[axis]);
      if (getWall(next) === 0) queue.push(next);
    }
  }

  return cells;
};

/** @typedef {{ amount: number, direction: Vector }} Ray */

/** Adds up what gets to each cell, as told by `getRays`. */
export const collectLight = (
  /** @type {Cells} */ cells,
  /** @type {(place: Vector) => Ray[]} */ getRays,
) => {
  /** @type {Light} */
  const light = new Float32Array(4 * lightX * lightY * lightZ);

  for (const [index, place] of cells) {
    let [sumX, sumY, sumZ, sum] = [0, 0, 0, 0];
    for (const { amount, direction } of getRays(place)) {
      const [x, y, z] = direction;

      sumX += x * amount;
      sumY += y * amount;
      sumZ += z * amount;
      sum += amount;
    }
    light.set([sumX, sumY, sumZ, sum], 4 * index);
  }

  return light;
};

/** Rays from all directions, each with its share of what `getAmount` tells. */
export const getRaysAround = (
  /** @type {number} */ count,
  /** @type {(direction: Vector) => number} */ getAmount,
) =>
  getDirections(count).map((direction) => ({
    amount: getAmount(direction) / count,
    direction,
  }));

/** Whether nothing is in the way to the outside. */
export const isOutside = (
  /** @type {Vector} */ place,
  /** @type {Vector} */ direction,
) => !castRay(place, direction);

/**
 * What the walls reflect to some cells. Which part of a wall is seen from where
 * is always the same, so that's only looked up for each light.
 *
 * The rays of all cells go in the same directions: what they miss then changes
 * smoothly from one cell to the next, there are no speckles.
 *
 * @returns {(source: Light, reflections: number) => Light}
 */
export const createReflector = (
  /** @type {Cells} */ cells,
  /** @type {number} */ rays,
) => {
  const directions = getDirections(rays);

  // for each ray: the cell in front of the wall it hits (or -1 for none), and
  // where that wall faces, as an index of `normals`
  const hits = new Int32Array(cells.size * rays).fill(-1);
  const facings = new Uint8Array(hits.length);
  /** @type {Vector[]} */
  const normals = [];

  for (const [row, place] of Array.from(cells.values()).entries()) {
    for (const [column, direction] of directions.entries()) {
      const hit = castRay(place, direction);
      if (!hit || hit.kind === GLASS) continue;

      const { normal, place: wall } = hit;
      // a bit in front of it
      const [x, y, z] = forAxes((axis) => wall[axis] + normal[axis] * RATIO);
      const isSame = (/** @type {Vector} */ other) =>
        other.every((value, axis) => value === normal[axis]);
      if (normals.every((other) => !isSame(other))) normals.push(normal);

      const ray = row * rays + column;
      hits[ray] = getLightIndex(x, y, z);
      facings[ray] = normals.findIndex((other) => isSame(other));
    }
  }

  const getReflected = (/** @type {Light} */ light) => {
    let ray = 0;

    return collectLight(cells, () =>
      directions.map((direction) => {
        const hit = hits[ray] ?? -1;
        const [normalX, normalY, normalZ] = normals[facings[ray] ?? 0] ?? [
          0, 0, 0,
        ];
        ray += 1;
        if (hit === -1) return { amount: 0, direction };

        const [x, y, z, amount] = getCell(light, hit);
        const front = x * normalX + y * normalY + z * normalZ;

        return {
          amount: (WALL_ALBEDO * Math.max(0, amount + 2 * front)) / rays,
          direction,
        };
      }),
    );
  };

  return (source, reflections) => {
    let light = source;

    for (let reflection = 1; reflection <= reflections; reflection += 1) {
      const reflected = getReflected(light);
      light = source.map((value, index) => value + (reflected[index] ?? 0));
    }

    return light;
  };
};

/**
 * RESULT: 4 bytes per cell. The direction is relative to the amount, of which the
 * square root is stored: like that, there are enough steps for what's dark.
 */

/** The indices of a cell and all around it. */
const getNear = (/** @type {number} */ index) =>
  [-1, 0, 1].flatMap((x) =>
    [-lightX, 0, lightX].flatMap((y) =>
      [-lightX * lightY, 0, lightX * lightY].map((z) => index + x + y + z),
    ),
  );

// The map looks between cells, so also into those in walls. They get the darkest
// light around them: what's on the other side may be outside.
const getDarkestNear = (
  /** @type {Light} */ light,
  /** @type {Cells} */ cells,
  /** @type {number} */ index,
) => {
  /** @type {ReturnType<typeof getCell> | undefined} */
  let darkest;

  for (const near of getNear(index)) {
    if (!cells.has(near)) continue;

    const cell = getCell(light, 4 * near);
    if (!darkest || cell[3] < darkest[3]) darkest = cell;
  }

  return darkest;
};

/** The bytes of some numbers, for a file. */
export const toBuffer = (/** @type {Float32Array | Uint32Array} */ numbers) =>
  Buffer.from(numbers.buffer, numbers.byteOffset, numbers.byteLength);

/** The indices of all cells. */
export const allIndices = Array.from(
  { length: lightX * lightY * lightZ },
  (_, index) => index,
);

/** Those of some cells, and of the ones in the walls around them. */
export const getIndices = (/** @type {Cells} */ cells) =>
  allIndices.filter(
    (index) =>
      cells.has(index) ||
      (getWall(getMiddle(index)) !== 0 &&
        getNear(index).some((near) => cells.has(near))),
  );

/** The light of some cells, by their index, as it's stored. */
export const encodeLight = (
  /** @type {Light} */ light,
  /** @type {Cells} */ cells,
  /** @type {number[]} */ indices,
) => {
  const bytes = indices.map((index) => {
    const [x, y, z, amount] = (cells.has(index)
      ? getCell(light, 4 * index)
      : getDarkestNear(light, cells, index)) ?? [0, 0, 0, 0];

    return [
      ...[x, y, z].map((value) => 127.5 + (127.5 * value) / (amount || 1)),
      255 * Math.sqrt(Math.min(1, amount)),
    ].map((value) => Math.round(value));
  });

  return Buffer.from(bytes.flat());
};
