import type { Mesh } from 'three/webgpu';

import type { Three } from './map-light.js';
import type { Point } from './map-rooms.js';
import type { CreateMaterial } from './map-solid.js';

/**
 * The terrace and the balcony, as measured there: all in m, and in the same
 * coordinates as the model. What's solid gets into that by `make add_outside`.
 */
export const terrace = {
  /** How high it is, compared to the floor of the flat. */
  floor: 0.1,
  max: [0, 13.57],
  min: [-2.39, 0.35],
  /** To the front only, `bottom` and `top` are from its floor on. */
  railing: { bottom: 0.11, middle: -2.355, top: 1.02 },
  /**
   * Frosted glass to both sides, from the wall up to `gap` before the railing
   * and as high as the ceiling inside.
   */
  screen: { ends: [0.385, 13.53], frame: 0.04, gap: 1.08, top: 2.73 },
} as const;

export const balcony = {
  floor: -0.15,
  max: [14.43, 13.44],
  min: [12.79, 9.376],
  /** From the floor of the flat down to its own, as wide as the windows. */
  step: { max: [12.79, 12.838], min: [12.664, 9.709] },
  /** Of concrete, `height` is from its floor on. */
  wall: { depth: 0.29, height: 0.94 },
} as const;

/** What one can stand on, up to the walls and the railing: as for a room. */
export const outsideOutlines: readonly (readonly Point[])[] = [
  [terrace.railing.middle + 0.03, 0.42, -0.01, 13.5] as const,
  [12.8, 9.38, balcony.max[0] - balcony.wall.depth, 13.43] as const,
].map(([left, front, right, back]) => [
  [left, front],
  [right, front],
  [right, back],
  [left, back],
]);

/** The glass at both ends of the terrace. Its frame is a part of the model. */
export const createScreens = (
  three: Three,
  tsl: typeof import('three/tsl'),
  createMaterial: CreateMaterial,
): Mesh[] => {
  const { floor, railing, screen } = terrace;
  const width = -(railing.middle + screen.gap);
  const height = screen.top - floor;

  const material = createMaterial(tsl.color('#ffffff'), {
    depthWrite: false,
    opacity: 0.6,
    side: three.DoubleSide,
    transparent: true,
  });

  return screen.ends.map((y) => {
    const pane = new three.Mesh(
      new three.PlaneGeometry(width, height),
      material,
    );
    pane.rotation.x = Math.PI / 2;
    pane.position.set(-width / 2, y, floor + height / 2);
    // before walls which are glass, as the panes of the windows
    pane.renderOrder = 1;

    return pane;
  });
};
