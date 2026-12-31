import type { Data3DTexture, Node, Object3D, Vector3 } from 'three/webgpu';

import daylightGrid from '../../../common/assets/floor-plan/daylight.bin';
import { fetchFile } from '../../util/fetch.js';

export type Three = typeof import('three/webgpu');
export type TSL = typeof import('three/tsl');

/** In degrees, the azimuth clockwise from the north. */
export type SunOnMap = { azimuth: number; elevation: number };

// where the back of the model (`y`) faces: the windows of the office (`x`) face
// 245°, measured on a map of the building
const BACK_AZIMUTH = 155;

// it's dark as long as the sun is that far below the horizon, and as bright as
// it gets once it's that far above
const NIGHT_ELEVATION = -12;
const DAY_ELEVATION = 15;

const colors = {
  day: '#f6f8ff',
  // not as dark as it is, to still see what is where
  night: '#5c6896',
  sunIsHigh: '#fff1d6',
  sunIsLow: '#ff9a4d',
};

// The eye gets used to the dark. So a tenth of the light looks a third as
// bright, and where there is hardly any, there is still something to be seen.
const ADAPTATION = 0.45;
const BRIGHTEST = 0.4;
const DARKEST = 0.3;

/** How bright it is outside, from 0 at night to 1 on a day. */
export const getDaytime = (three: Three, { elevation }: SunOnMap): number =>
  three.MathUtils.smoothstep(elevation, NIGHT_ELEVATION, DAY_ELEVATION);

/** Half the size of what can have a shadow, in m. */
const SHADOW_REACH = 10;
const SUN_DISTANCE = 20;

/** Where a grid is in the model (in m), and how many cells it has. */
type Grid = {
  cell: number;
  origin: readonly number[];
  size: readonly number[];
};

/** What is found in a grid, by a place in the model and what it faces. */
export type Lookup<T extends 'float' | 'vec3' | 'vec4'> = (
  position: Node<'vec3'>,
  normal: Node<'vec3'>,
) => Node<T>;

/** Lets a shader look into a grid with 4 bytes per cell. */
export const createGrid = (
  three: Three,
  tsl: TSL,
  { cell, origin, size }: Grid,
  data: Uint8Array<ArrayBuffer>,
): { lookUp: Lookup<'vec4'>; texture: Data3DTexture } => {
  const [x = 0, y = 0, z = 0] = origin;
  const [width = 1, height = 1, depth = 1] = size;

  const texture = new three.Data3DTexture(data, width, height, depth);
  texture.magFilter = three.LinearFilter;
  texture.minFilter = three.LinearFilter;
  texture.needsUpdate = true;

  return {
    lookUp: (position, normal) => {
      // from a cell in front of it, not from within the wall
      const place = position
        .add(normal.mul(cell))
        .sub(tsl.vec3(x, y, z))
        .div(tsl.vec3(width, height, depth).mul(cell));

      return tsl.texture3D(texture, place, 0);
    },
    texture,
  };
};

/** How bright a surface looks by the light in a grid (see `light-grid.js`). */
export const getBrightness = (
  found: Node<'vec4'>,
  normal: Node<'vec3'>,
): Node<'float'> => {
  // as they were stored
  const amount = found.a.mul(found.a);
  const direction = found.rgb.mul(2).sub(1);
  const light = amount.mul(direction.dot(normal).mul(2).add(1));

  return light.div(BRIGHTEST).clamp(0, 1).pow(ADAPTATION);
};

/**
 * The light from the sky, as calculated by `scripts/bake-light.js`: how much gets
 * to a surface, from 0 to 1.
 */
export const loadDaylight = async (
  three: Three,
  tsl: TSL,
): Promise<Lookup<'float'>> => {
  const file = await fetchFile(daylightGrid);

  const header = new Float32Array(file, 0, 7);
  const [x = 0, y = 0, z = 0, cell = 1, ...size] = header;

  const { lookUp } = createGrid(
    three,
    tsl,
    { cell, origin: [x, y, z], size },
    new Uint8Array(file, header.byteLength),
  );

  return (position, normal) =>
    tsl.mix(DARKEST, 1, getBrightness(lookUp(position, normal), normal));
};

/**
 * The light of the sun and the sky in the model, which has its middle at
 * `center`.
 */
export const createSun = (
  three: Three,
  parent: Object3D,
  center: Vector3,
): { setSun: (position: SunOnMap) => void; updateShadows: () => void } => {
  const { clamp, degToRad } = three.MathUtils;

  // as bright as it is, times pi: that's how a surface reflects it
  const sky = new three.AmbientLight('white', Math.PI);

  const sun = new three.DirectionalLight();
  sun.target.position.copy(center);
  sun.castShadow = true;
  // only as told to, not in each frame
  sun.shadow.autoUpdate = false;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, {
    bottom: -SHADOW_REACH,
    far: SUN_DISTANCE + SHADOW_REACH,
    left: -SHADOW_REACH,
    near: SUN_DISTANCE - SHADOW_REACH,
    right: SHADOW_REACH,
    top: SHADOW_REACH,
  });
  parent.add(sky, sun, sun.target);

  const updateShadows = () => {
    sun.shadow.needsUpdate = true;
  };

  const setSun = (position: SunOnMap) => {
    const { azimuth, elevation } = position;
    const angle = degToRad(azimuth - BACK_AZIMUTH);
    const height = degToRad(elevation);
    sun.position
      .set(
        Math.sin(angle) * Math.cos(height),
        Math.cos(angle) * Math.cos(height),
        Math.sin(height),
      )
      .multiplyScalar(SUN_DISTANCE)
      .add(center);

    const strength = clamp(elevation / DAY_ELEVATION, 0, 1);
    sun.color
      .set(colors.sunIsLow)
      .lerp(new three.Color(colors.sunIsHigh), strength);
    sun.intensity = 5 * Math.sqrt(strength);
    sky.color
      .set(colors.night)
      .lerp(new three.Color(colors.day), getDaytime(three, position));

    updateShadows();
  };

  return { setSun, updateShadows };
};
