#!/usr/bin/env node

/**
 * How much light of the sky gets to each place in the flat: through its windows,
 * and from there on from wall to wall. That only depends on the model, so it's
 * calculated once (`make bake_light`) and looked up by the map.
 */

import { writeFile } from 'node:fs/promises';

import {
  allIndices,
  close,
  collectLight,
  createReflector,
  encodeLight,
  getAllCells,
  getRaysAround,
  grid,
  isOutside,
  toBuffer,
  WALL,
} from './light-grid.js';

const RESULT = 'src/common/assets/floor-plan/daylight.bin';

// many, as the windows are small
const SKY_RAYS = 2048;
// the ground outside and other houses, compared to the sky
const GROUND_LIGHT = 0.35;

// the entry door is always closed, and there is no sky behind it
close([3.72, 0.07, 0], [4.71, 0.3, 2.16], WALL);

/** The sky, or below the horizon the ground. */
const getSkyLight = (/** @type {number} */ z) =>
  GROUND_LIGHT + (1 - GROUND_LIGHT) * Math.min(1, Math.max(0, 3 * z));

const cells = getAllCells();
const skyLight = collectLight(cells, (place) =>
  getRaysAround(SKY_RAYS, (direction) =>
    isOutside(place, direction) ? getSkyLight(direction[2]) : 0,
  ),
);
const light = createReflector(cells, 256)(skyLight, 6);

// where the grid is and how large (7 numbers), then its cells
const header = new Float32Array([...grid.origin, grid.cell, ...grid.size]);

await writeFile(
  RESULT,
  Buffer.concat([toBuffer(header), encodeLight(light, cells, allIndices)]),
);
