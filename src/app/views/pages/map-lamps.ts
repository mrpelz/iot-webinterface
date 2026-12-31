import type { Node } from 'three/webgpu';

import lampsGrid from '../../../common/assets/floor-plan/lamps.bin';
import { fetchFile } from '../../util/fetch.js';
import {
  createGrid,
  getBrightness,
  getDaytime,
  SunOnMap,
  Three,
  TSL,
} from './map-light.js';

/** A lamp which is on, by its room and its name in there. */
export type LampOnMap = {
  /** From 0 to 1. */
  brightness: number;
  color: string;
  key: string;
};

/** What `scripts/bake-lamps.js` tells about what is in its file. */
type Index = {
  areas: { cells: number; lamps: string[][] }[];
  cell: number;
  origin: number[];
  size: number[];
};

/** How the light of a lamp spreads: 4 bytes for each of these cells. */
type LampLight = { cells: Uint32Array; light: Uint8Array };

// next to the sun, not much is left of the lamps
const DAY_STRENGTH = 0.25;

const parseLamps = (file: ArrayBuffer) => {
  const [length = 0] = new Uint32Array(file, 0, 1);
  const index = JSON.parse(
    new TextDecoder().decode(new Uint8Array(file, 4, length)),
  ) as Index;

  const lamps = new Map<string, LampLight>();
  let start = 4 + length;

  for (const area of index.areas) {
    const cells = new Uint32Array(file, start, area.cells);
    start += cells.byteLength;

    for (const keys of area.lamps) {
      const light = new Uint8Array(file, start, 4 * area.cells);
      start += light.byteLength;

      for (const key of keys) lamps.set(key, { cells, light });
    }
  }

  return { index, lamps };
};

/**
 * The light of the lamps. How it spreads is known for each of them, so what's on
 * is only to be added up: as one grid with how much light there is and where most
 * of it comes from, and one with its color.
 */
export const loadLamps = async (
  three: Three,
  tsl: TSL,
): Promise<{
  getLampLight: (position: Node<'vec3'>, normal: Node<'vec3'>) => Node<'vec3'>;
  setLamps: (lamps: LampOnMap[]) => void;
  setSun: (sun: SunOnMap) => void;
}> => {
  const { index, lamps } = parseLamps(await fetchFile(lampsGrid));

  const [width = 1, height = 1, depth = 1] = index.size;
  const count = width * height * depth;

  const light = new Uint8Array(4 * count);
  const tint = new Uint8Array(4 * count);
  const lightGrid = createGrid(three, tsl, index, light);
  const tintGrid = createGrid(three, tsl, index, tint);
  const strength = tsl.uniform(1);

  // for each cell: the direction (3 values) and amount of light, and its color
  const sums = new Float32Array(7 * count);
  const add = (place: number, value: number) => {
    sums[place] = (sums[place] ?? 0) + value;
  };

  const addLamp = ({ brightness, color, key }: LampOnMap) => {
    const lamp = lamps.get(key);
    if (!lamp) return;

    const { b, g, r } = new three.Color(color);

    for (const [place, cell] of lamp.cells.entries()) {
      const read = (part: number) => lamp.light[4 * place + part] ?? 0;
      const amount = brightness * (read(3) / 255) ** 2;

      for (let axis = 0; axis < 3; axis += 1) {
        add(7 * cell + axis, (read(axis) / 127.5 - 1) * amount);
      }
      add(7 * cell + 3, amount);
      add(7 * cell + 4, r * amount);
      add(7 * cell + 5, g * amount);
      add(7 * cell + 6, b * amount);
    }
  };

  const setLamps = (shown: LampOnMap[]) => {
    sums.fill(0);
    for (const lamp of shown) addLamp(lamp);

    for (let cell = 0; cell < count; cell += 1) {
      const read = (part: number) => sums[7 * cell + part] ?? 0;
      const amount = read(3);

      // as in the file, the color is relative to the amount, too
      for (let part = 0; part < 3; part += 1) {
        light[4 * cell + part] = 127.5 + (127.5 * read(part)) / (amount || 1);
        tint[4 * cell + part] = (255 * read(4 + part)) / (amount || 1);
      }
      light[4 * cell + 3] = 255 * Math.sqrt(Math.min(1, amount));
    }

    lightGrid.texture.needsUpdate = true;
    tintGrid.texture.needsUpdate = true;
  };

  return {
    getLampLight: (position, normal) =>
      tintGrid
        .lookUp(position, normal)
        .rgb.mul(getBrightness(lightGrid.lookUp(position, normal), normal))
        .mul(strength),
    setLamps,
    setSun: (sun) => {
      strength.value = three.MathUtils.lerp(
        1,
        DAY_STRENGTH,
        getDaytime(three, sun),
      );
    },
  };
};
