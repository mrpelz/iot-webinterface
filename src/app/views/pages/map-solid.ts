import type {
  BufferGeometry,
  Group,
  Material,
  MeshLambertNodeMaterial,
  MeshLambertNodeMaterialParameters,
  Node,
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

export type CreateSolid = (
  geometry: BufferGeometry,
  color: Color,
  options?: {
    /** By default it does. */
    castShadow?: boolean;
    /** From solid (0) to glass (1). By default as much as it's in the way. */
    glassiness?: Node<'float'>;
    /** What is glass is seen through all glass with a higher one. */
    order?: number;
  },
) => Group;

// what turns to glass still has a bit of a color, in particular at its edges and
// its upper side
const GLASS_COLOR = '#d5e8ff';
const OPACITY = { edge: 0.35, middle: 0.1, top: 0.3 };

// If less than that of a room is hidden behind it (in m), it stays solid, so all
// walls do as seen from above. From the other one on, it's glass.
const HIDDEN = { glass: 1.2, solid: 0.35 };

// Where that's looked at: at the floor, but if the view only gets there beyond the
// flat, further up. Else a wall would hide those at the other end of a room.
const HEIGHTS = [0, 0.75, 1.5];

// all of the flat in the model, with some room around it
const AREA = { size: 18, start: -3 };
const PIXELS_PER_METER = 20;
// up to the middle of the walls around a room
const WALL_REACH = 0.15;

/**
 * Everything solid: walls and doors, later also the furniture. Whatever is in
 * the way of what's to be seen, turns to glass there: that is, if behind it there
 * is a room that's to be seen.
 */
export const createSolids = (
  three: Three,
  tsl: TSL,
  /** Where the surface of a thing is in the model, and where the camera is. */
  { eye, place }: { eye: Node<'vec3'>; place: Node<'vec3'> },
  facing: Node<'vec3'>,
  createMaterial: CreateMaterial,
): {
  createSolid: CreateSolid;
  setSeen: (outlines: Outline[], all: Outline[]) => void;
} => {
  // a map: blue is all of the flat, and red what's to be seen of it
  const canvas = document.createElement('canvas');
  canvas.width = AREA.size * PIXELS_PER_METER;
  canvas.height = canvas.width;
  const context = canvas.getContext('2d');

  const map = new three.CanvasTexture(canvas);
  map.flipY = false;

  const paint = (color: string, outlines: Outline[]) => {
    if (!context) return;

    context.fillStyle = color;
    context.strokeStyle = color;

    for (const outline of outlines) {
      context.beginPath();
      for (const point of outline) context.lineTo(...point);
      context.closePath();
      context.fill();
      context.stroke();
    }
  };

  const setSeen = (outlines: Outline[], all: Outline[]) => {
    if (!context) return;

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = 'black';
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.scale(PIXELS_PER_METER, PIXELS_PER_METER);
    context.translate(-AREA.start, -AREA.start);
    context.lineWidth = 2 * WALL_REACH;
    paint('blue', all);
    paint('magenta', outlines);

    map.needsUpdate = true;
  };

  // from the surface on along the view, down to a height
  const views = HEIGHTS.map((height) => {
    const hidden = place.xy
      .sub(eye.xy)
      .mul(place.z.sub(height).max(0).div(eye.z.sub(place.z).max(0.01)));
    const found = tsl.texture(
      map,
      place.xy.add(hidden).sub(AREA.start).div(AREA.size),
    );

    return {
      inTheWay: tsl
        .smoothstep(HIDDEN.solid, HIDDEN.glass, hidden.length())
        .mul(found.r),
      isInFlat: found.b,
    };
  });
  // the first one which is in the flat
  // eslint-disable-next-line unicorn/no-array-reduce -- one inside the other
  const inTheWay = views.reduceRight<Node<'float'>>(
    (above, view) => tsl.mix(above, view.inTheWay, view.isInFlat),
    tsl.float(0),
  );

  // more of it at the edges, where it's looked at from the side
  const edge = tsl.normalView
    .dot(tsl.positionViewDirection)
    .abs()
    .oneMinus()
    .pow(2);
  const opacity = tsl
    .mix(OPACITY.middle, OPACITY.edge, edge)
    .max(tsl.step(0.9, facing.z).mul(OPACITY.top));

  const createSolid: CreateSolid = (
    geometry,
    color,
    { castShadow = true, glassiness = inTheWay, order = 2 } = {},
  ) => {
    const isGlass = glassiness.greaterThan(0.01);

    const solid = createMaterial(color);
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

    const group = new three.Group();
    const add = (material: Material, renderOrder: number) => {
      const mesh = new three.Mesh(geometry, material);
      mesh.renderOrder = renderOrder;
      mesh.receiveShadow = true;
      group.add(mesh);

      return mesh;
    };

    add(solid, 0).castShadow = castShadow;
    add(depth, order);
    add(glass, order + 0.5);

    return group;
  };

  return { createSolid, setSeen };
};
