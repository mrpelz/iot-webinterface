import type {
  BufferGeometry,
  Group,
  Material,
  MeshLambertNodeMaterial,
  MeshLambertNodeMaterialParameters,
  Node,
  Vector3,
} from 'three/webgpu';

import type { Three, TSL } from './map-light.js';
import type { Point } from './map-rooms.js';

/** Calculated in a shader. */
export type Color = Node<'color'> | Node<'vec3'>;

type Outline = readonly Point[];

/** What all things are made of, lit by the sky, the sun and the lamps. */
export type CreateMaterial = (
  color: Color,
  parameters?: MeshLambertNodeMaterialParameters,
) => MeshLambertNodeMaterial;

/** Of something solid, which turns to glass where it's in the way. */
type SolidMaterials = {
  /** Only how far away it is, for the glass. */
  depth: Material;
  glass: Material;
  solid: Material;
};

/** Best only once for all things of a kind: it takes long to prepare them. */
export type CreateSolidMaterials = (
  color: Color,
  options?: {
    /** Where it is: then all of it is either solid or glass, as the wall there. */
    at?: Node<'vec2'>;
  },
) => SolidMaterials;

export type CreateSolid = (
  geometry: BufferGeometry,
  materials: SolidMaterials,
  castShadow?: boolean,
) => Group;

/** A side of a room, and the wall behind it up to the next room. */
type Side = {
  edge: [Point, Point];
  outwards: Point;
  /** How thick the wall is where it begins and ends. */
  thickness: [number, number];
  wall: Outline;
};

/**
 * Where two walls meet, there is a piece of them which is next to no room. It
 * only turns to glass if both do, or else one of them would have a gap.
 */
type Joint = { between: [Side, Side]; piece: Outline };

// what turns to glass still has a bit of a color, in particular at its edges and
// its upper side
const GLASS_COLOR = '#d5e8ff';
const OPACITY = { edge: 0.35, middle: 0.1, top: 0.3 };

export const WALL_HEIGHT = 2.75;

// If a wall hides less than that of the floor behind it (in m), it stays solid,
// so all walls do as seen from above. From the other one on, it's glass.
const HIDDEN = { glass: 1.2, solid: 0.35 };

// how thick a wall is at most, between two rooms and to the outside
const MAX_THICKNESS = { inside: 0.8, outside: 0.45 };

// in how small steps the walls are looked for
const STEP = 0.05;
const STEP_ALONG = 0.2;

// all of the flat in the model, with some room around it
const AREA = { size: 18, start: -3 };
const PIXELS_PER_METER = 20;

const isWithin = ([x, y]: Point, outline: Outline) => {
  let isInside = false;
  for (const [index, [x1, y1]] of outline.entries()) {
    const [x2, y2] = outline.at(index - 1) as Point;
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) {
      isInside = !isInside;
    }
  }

  return isInside;
};

/** The sides of a room, each with its wall: what isn't in any other room. */
const getSides = (room: Outline, rooms: Outline[]): Side[] =>
  room.map((start, index) => {
    const end = room[(index + 1) % room.length] as Point;
    const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
    const along: Point = [
      (end[0] - start[0]) / length,
      (end[1] - start[1]) / length,
    ];

    // `distance` along the side, and how far from there out of the room
    const createPlace =
      ([outX, outY]: Point) =>
      (distance: number, out: number): Point => [
        start[0] + along[0] * distance + outX * out,
        start[1] + along[1] * distance + outY * out,
      ];

    const right: Point = [along[1], -along[0]];
    const outwards: Point = isWithin(
      createPlace(right)(length / 2, STEP / 2),
      room,
    )
      ? [-along[1], along[0]]
      : right;
    const getSpot = createPlace(outwards);

    const getThickness = (distance: number) => {
      const steps = Array.from(
        { length: MAX_THICKNESS.inside / STEP },
        (_, step) => step * STEP,
      );

      return (
        steps.find((out) => {
          const spot = getSpot(distance, out + STEP / 2);

          return rooms.some((other) => isWithin(spot, other));
        }) ?? MAX_THICKNESS.outside
      );
    };

    const count = Math.ceil(length / STEP_ALONG);
    const back = Array.from({ length: count }, (_, step) => {
      const from = (length * step) / count;
      const to = (length * (step + 1)) / count;
      const thickness = getThickness((from + to) / 2);

      return [getSpot(from, thickness), getSpot(to, thickness)];
    }).flat();

    return {
      edge: [start, end],
      outwards,
      thickness: [getThickness(STEP), getThickness(length - STEP)],
      // a bit into the room, as what's drawn has soft edges
      wall: [getSpot(0, -STEP), ...back, getSpot(length, -STEP)],
    };
  });

/** From a point, some way into a direction. */
const move = ([x, y]: Point, [toX, toY]: Point, way: number): Point => [
  x + toX * way,
  y + toY * way,
];

/** The corners of a room: from the end of each side to the start of the next. */
const getCorners = (sides: Side[]): Joint[] =>
  sides.map((side, index) => {
    const next = sides[(index + 1) % sides.length] as Side;
    const corner = side.edge[1];
    const out = move(corner, side.outwards, side.thickness[1]);

    return {
      between: [side, next],
      piece: [
        corner,
        out,
        move(out, next.outwards, next.thickness[0]),
        move(corner, next.outwards, next.thickness[0]),
      ],
    };
  });

/** Where a wall goes on in the next room, behind the one between both rooms. */
const getPassages = (sides: Side[]): Joint[] =>
  sides.flatMap((side) =>
    sides.flatMap((next): Joint[] => {
      const isParallel =
        side.outwards[0] * next.outwards[0] +
          side.outwards[1] * next.outwards[1] >
        0.99;
      if (side === next || !isParallel) return [];

      // the rooms are drawn in both directions
      return ([0, 1] as const).flatMap((at) => {
        const other = at === 0 ? 1 : 0;
        const [from, to] = [side.edge[at], next.edge[other]];
        const away = move(from, side.edge[other], -1);
        const gap: Point = [to[0] - from[0], to[1] - from[1]];

        // not back along the side itself
        const isAhead = gap[0] * away[0] + gap[1] * away[1] > 0;
        if (!isAhead || Math.hypot(...gap) > MAX_THICKNESS.inside) return [];

        return {
          between: [side, next],
          piece: [
            from,
            move(from, side.outwards, side.thickness[at]),
            move(to, next.outwards, next.thickness[other]),
            to,
          ],
        };
      });
    }),
  );

/**
 * Everything solid: walls and doors, later also the furniture. Whatever is in
 * the way of what's to be seen, turns to glass. That is found out for each place
 * in the plan, not for each point of a wall: so it's always all of a wall, and
 * nothing of its inside is left to be seen through its front.
 */
export const createSolids = (
  three: Three,
  tsl: TSL,
  /** Where the surface of a thing is in the model, and where it faces. */
  [place, facing]: readonly [Node<'vec3'>, Node<'vec3'>],
  isAlwaysSolid: Node<'bool'>,
  /** What is around the walls. */
  rooms: Outline[],
  createMaterial: CreateMaterial,
): {
  createSolid: CreateSolid;
  createSolidMaterials: CreateSolidMaterials;
  /** `eye` is where the camera is. Without a room, all of them are to be seen. */
  setSeen: (eye: Vector3, room?: Outline) => void;
} => {
  // a map of the plan: white is what's in the way
  const canvas = document.createElement('canvas');
  canvas.width = AREA.size * PIXELS_PER_METER;
  canvas.height = canvas.width;
  const context = canvas.getContext('2d');

  const map = new three.CanvasTexture(canvas);
  map.flipY = false;

  const sides = new Map(rooms.map((room) => [room, getSides(room, rooms)]));
  const joints = [
    ...Array.from(sides.values()).flatMap((ofRoom) => getCorners(ofRoom)),
    ...getPassages(Array.from(sides.values()).flat()),
  ];

  const paint = (outline: Outline) => {
    context?.beginPath();
    for (const point of outline) context?.lineTo(...point);
    context?.closePath();
    context?.fill();
    // no gaps between two of them
    context?.stroke();
  };

  const setSeen = (eye: Vector3, seenRoom?: Outline) => {
    if (!context) return;

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalCompositeOperation = 'source-over';
    context.fillStyle = 'black';
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.scale(PIXELS_PER_METER, PIXELS_PER_METER);
    context.translate(-AREA.start, -AREA.start);
    context.lineWidth = 1 / PIXELS_PER_METER;
    // of what is painted twice, the lighter one counts
    context.globalCompositeOperation = 'lighten';

    // From the camera to the top of a wall and on to the floor: how long the
    // second part is, compared to the first one.
    const reach = WALL_HEIGHT / Math.max(eye.z - WALL_HEIGHT, 0.1);
    // what hides a point of the floor is up to there
    const getNearest = ([x, y]: Point): Point => [
      (x + eye.x * reach) / (1 + reach),
      (y + eye.y * reach) / (1 + reach),
    ];

    const seenSides = seenRoom
      ? (sides.get(seenRoom) ?? [])
      : Array.from(sides.values()).flat();

    const setGlassiness = (glassiness: number) => {
      context.fillStyle = `rgb(${255 * glassiness} 0 0)`;
      context.strokeStyle = context.fillStyle;
    };

    const glass = new Map<Side, number>();
    for (const side of seenSides) {
      const { edge, outwards, wall } = side;
      const [start, end] = edge;
      const distance =
        (eye.x - start[0]) * outwards[0] + (eye.y - start[1]) * outwards[1];
      const glassiness = three.MathUtils.smoothstep(
        distance * reach,
        HIDDEN.solid,
        HIDDEN.glass,
      );
      if (glassiness === 0) continue;

      glass.set(side, glassiness);
      setGlassiness(glassiness);
      paint(wall);
      // also other walls in front of it
      if (seenRoom) paint([start, end, getNearest(end), getNearest(start)]);
    }

    for (const { between, piece } of joints) {
      setGlassiness(Math.min(...between.map((side) => glass.get(side) ?? 0)));
      paint(piece);
    }

    map.needsUpdate = true;
  };

  // more of it at the edges, where it's looked at from the side
  const edge = tsl.normalView
    .dot(tsl.positionViewDirection)
    .abs()
    .oneMinus()
    .pow(2);
  const opacity = tsl
    .mix(OPACITY.middle, OPACITY.edge, edge)
    .max(tsl.step(0.9, facing.z).mul(OPACITY.top));

  const createSolidMaterials: CreateSolidMaterials = (
    color,
    { at = place.xy } = {},
  ) => {
    const glassiness = tsl.select(
      isAlwaysSolid,
      0,
      tsl.texture(map, at.sub(AREA.start).div(AREA.size)).r,
    );
    const isGlass = glassiness.greaterThan(0.01);

    // also from inside, for the ground below a wall of glass
    const solid = createMaterial(color, { side: three.DoubleSide });
    solid.maskNode = isGlass.not();
    // the sun has another view
    solid.maskShadowNode = tsl.bool(true);

    // First only how far away it is: then just its front is seen, not all that is
    // behind it, too. A bit further, so the front itself isn't hidden by it.
    const depth = new three.MeshBasicNodeMaterial({
      colorWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
      transparent: true,
    });
    depth.maskNode = isGlass;

    const glass = createMaterial(
      tsl.mix(color, tsl.color(GLASS_COLOR), glassiness),
      { depthWrite: false, transparent: true },
    );
    glass.maskNode = isGlass;
    glass.opacityNode = tsl.mix(1, opacity, glassiness);

    return { depth, glass, solid };
  };

  const createSolid: CreateSolid = (
    geometry,
    { depth, glass, solid },
    castShadow = true,
  ) => {
    const group = new three.Group();
    const add = (material: Material, renderOrder: number) => {
      const mesh = new three.Mesh(geometry, material);
      mesh.renderOrder = renderOrder;
      mesh.receiveShadow = true;
      group.add(mesh);

      return mesh;
    };

    add(solid, 0).castShadow = castShadow;
    add(depth, 2);
    add(glass, 2.5);

    return group;
  };

  return { createSolid, createSolidMaterials, setSeen };
};
