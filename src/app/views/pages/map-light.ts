import type { Node, Object3D, Vector3 } from 'three/webgpu';

import daylightGrid from '../../../common/assets/floor-plan/daylight.bin';

type Three = typeof import('three/webgpu');
type TSL = typeof import('three/tsl');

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
  // not as dark as it is: no lamps are shown yet
  night: '#8794bd',
  sunIsHigh: '#fff1d6',
  sunIsLow: '#ff9a4d',
};

// The eye gets used to the dark. So a tenth of the light looks a third as
// bright, and where there is hardly any, there is still something to be seen.
const ADAPTATION = 0.45;
const BRIGHTEST = 0.4;
const DARKEST = 0.3;

/** Half the size of what can have a shadow, in m. */
const SHADOW_REACH = 10;
const SUN_DISTANCE = 20;

/**
 * The light from the sky, as calculated by `scripts/bake-light.js`: how much gets
 * to a surface, from 0 to 1, by where it is in the model and what it faces.
 */
export const loadDaylight = async (
  three: Three,
  tsl: TSL,
): Promise<(position: Node<'vec3'>, normal: Node<'vec3'>) => Node<'float'>> => {
  const response = await fetch(daylightGrid);
  const file = await response.arrayBuffer();

  const header = new Float32Array(file, 0, 7);
  const [x = 0, y = 0, z = 0, cell = 1, ...size] = header;
  const [width = 1, height = 1, depth = 1] = size;

  const texture = new three.Data3DTexture(
    new Uint8Array(file, header.byteLength),
    width,
    height,
    depth,
  );
  texture.magFilter = three.LinearFilter;
  texture.minFilter = three.LinearFilter;
  texture.needsUpdate = true;

  return (position, normal) => {
    // from a cell in front of it, not from within the wall
    const place = position
      .add(normal.mul(cell))
      .sub(tsl.vec3(x, y, z))
      .div(tsl.vec3(width, height, depth).mul(cell));
    const found = tsl.texture3D(texture, place, 0);

    // as they were stored
    const amount = found.a.mul(found.a);
    const direction = found.rgb.mul(2).sub(1);
    const light = amount.mul(direction.dot(normal).mul(2).add(1));

    return tsl.mix(
      DARKEST,
      1,
      light.div(BRIGHTEST).clamp(0, 1).pow(ADAPTATION),
    );
  };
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
  const { clamp, degToRad, smoothstep } = three.MathUtils;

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

  const setSun = ({ azimuth, elevation }: SunOnMap) => {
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
      .lerp(
        new three.Color(colors.day),
        smoothstep(elevation, NIGHT_ELEVATION, DAY_ELEVATION),
      );

    updateShadows();
  };

  return { setSun, updateShadows };
};
