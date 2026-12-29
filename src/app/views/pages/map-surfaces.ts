import type { Node } from 'three/webgpu';

import type { TSL } from './map-light.js';
import { balcony, terrace } from './map-outside.js';
import { getExtent, mapRooms, Point } from './map-rooms.js';

// as described for the building: oak and tiles inside, slabs on the terrace
const colors = {
  bathroom: '#c3c3c1',
  concrete: '#b4b2ad',
  oak: '#e3cfb4',
  paint: '#96989a',
  slabs: '#cbc8c1',
  steel: '#9ba1a7',
  storage: '#77797c',
  wall: '#ffffff',
};

/** From the middle of one joint to the next, and how wide it is: in m. */
const JOINTS = { slabs: [0.4, 0.006], tiles: [0.3, 0.004] } as const;

/**
 * What the model is made of, by where it is: there is only one of it, and it
 * knows no colors.
 */
export const createSurfaces = (
  tsl: TSL,
  { x, y, z }: Node<'vec3'>,
): {
  color: Node<'vec3'>;
  /** Never turns to glass: the floor, and what's low enough to look over it. */
  isAlwaysSolid: Node<'bool'>;
} => {
  const paint = (color: string) => tsl.color(color).rgb;

  const isWithin = ([x1, y1]: Point, [x2, y2]: Point) =>
    x
      .greaterThan(x1)
      .and(x.lessThan(x2))
      .and(y.greaterThan(y1))
      .and(y.lessThan(y2));

  const isTerrace = x.lessThan(-0.005);
  const isBalcony = isWithin(
    [balcony.min[0] + 0.005, balcony.min[1] + 0.001],
    [balcony.max[0] + 0.005, balcony.max[1] - 0.001],
  );

  // covered with metal, from the windows on
  const isStep = isWithin(
    [balcony.step.min[0] - 0.08, balcony.step.min[1]],
    [balcony.step.max[0] + 0.001, balcony.step.max[1]],
  );

  const ground = tsl.select(
    isTerrace,
    terrace.floor,
    tsl.select(isBalcony, balcony.floor, 0),
  );
  // the ground below the walls is like them, and so is the edge of the floor
  const isFloor = z
    .lessThan(ground.add(0.01))
    .and(tsl.frontFacing)
    .and(tsl.normalGeometry.z.greaterThan(0.5).or(isTerrace).or(isBalcony));

  // From afar, a joint is narrower than a pixel. Then it's drawn as wide as one,
  // but fainter.
  const withJoints = (
    color: string,
    [size, width]: readonly [number, number],
  ) => {
    const place = tsl.vec2(x, y).div(size);
    const pixel = place.fwidth();
    const drawn = pixel.max(width / size);

    // how far away the closest joint is, in both directions
    const distance = place.fract().sub(0.5).abs().oneMinus().sub(0.5);
    const line = tsl
      .smoothstep(drawn, drawn.add(pixel), distance.mul(2))
      .oneMinus()
      .mul(tsl.vec2(width / size).div(drawn));

    return paint(color).mul(line.x.max(line.y).mul(0.35).oneMinus());
  };

  const isIn = (name: 'mrpelzBathroom' | 'storageRoom' | 'tsiaBathroom') => {
    const { max, min } = getExtent(mapRooms[name]?.outline ?? []);

    return isWithin(min, max);
  };

  const inside = tsl.select(
    isIn('storageRoom'),
    withJoints(colors.storage, JOINTS.tiles),
    tsl.select(
      isIn('mrpelzBathroom').or(isIn('tsiaBathroom')),
      withJoints(colors.bathroom, JOINTS.tiles),
      paint(colors.oak),
    ),
  );

  const floor = tsl.select(
    isTerrace,
    withJoints(colors.slabs, JOINTS.slabs),
    tsl.select(
      isBalcony,
      paint(colors.paint),
      tsl.select(isStep, paint(colors.steel), inside),
    ),
  );
  const wall = tsl.select(
    isTerrace,
    paint(colors.steel),
    tsl.select(isBalcony, paint(colors.concrete), paint(colors.wall)),
  );

  return {
    color: tsl.select(isFloor, floor, wall),
    isAlwaysSolid: z.lessThan(0.01).or(isTerrace).or(isBalcony),
  };
};
