import type { BufferGeometry, Group, Material, Mesh } from 'three/webgpu';

import type { Three, TSL } from './map-light.js';
import type { Opening } from './map-openings.js';
import type { Point } from './map-rooms.js';
import type { CreateSolid, CreateSolidMaterials } from './map-solid.js';

/** What it's made of, by its color. */
type Part = [color: string, geometry: BufferGeometry];

type Place = [x: number, y: number, z: number];

type Rectangle = { bottom: number; left: number; right: number; top: number };

type LeafParts = {
  /** What stays in the wall. */
  frame: Part[];
  glass?: Mesh;
  leaf: Part[];
  /** Of the leaf in its opening, what it turns around is there. */
  place: Place;
};

type Merge = (geometries: BufferGeometry[]) => BufferGeometry;

const colors = {
  door: '#f4f2ec',
  frame: '#fbfbfa',
  frameOutside: '#4b5056',
  hole: '#1c1c1e',
  steel: '#a9adb3',
};

/**
 * An interior door as usual in Germany (DIN 18101), all in m: a leaf with a rim
 * that lies on its frame, for an opening of 885mm it's 860mm wide.
 */
const DOOR = {
  /** Around the opening on both sides of the wall: how thick and wide. */
  casing: { thickness: 0.012, width: 0.06 },
  /** From the floor to the handle, and from there down to the keyhole. */
  handle: { height: 1.05, keyhole: 0.072, toEdge: 0.068 },
  /** From the top of the leaf to the upper hinge, and to the lower one. */
  hinge: { distance: 1.435, fromTop: 0.241, height: 0.09, radius: 0.008 },
  /** How much smaller than the opening the leaf is. */
  leaf: { height: 0.055, width: 0.02 },
  /** How much of the opening the frame takes at each side. */
  lining: 0.027,
  /** The leaf without its rim is that much smaller at each side. */
  rim: { inset: 0.013, thickness: 0.013 },
  thickness: 0.039,
};

/** A window with one sash, which is a bit in front of its frame. */
const WINDOW = {
  frame: { depth: 0.07, width: 0.045 },
  handle: { height: 1.05, length: 0.12 },
  /** How thick what's dark is, on the outer side of the frame and the sash. */
  outside: 0.005,
  sash: { depth: 0.075, inset: 0.03, width: 0.075 },
};

/**
 * Doors and windows. Each is drawn as if it was closed: along `x` from its hinge
 * on, and with the side to which it opens at `y` above 0.
 */
export const createLeaves = (
  three: Three,
  tsl: TSL,
  mergeGeometries: Merge,
  {
    createSolid,
    createSolidMaterials,
  }: {
    createSolid: CreateSolid;
    createSolidMaterials: CreateSolidMaterials;
  },
  pane: Material,
): ((opening: Opening) => { leaf: Group; whole: Group }) => {
  // the same for all of them, so the color and the place are in the geometry
  const materials = createSolidMaterials(tsl.vertexColor().rgb, {
    at: tsl.attribute<'vec2'>('place', 'vec2'),
  });

  /** One piece out of several, each with a color of its own. */
  const createParts = (parts: Part[], at: Point) => {
    const painted = parts.map(([color, geometry]) => {
      const { b, g, r } = new three.Color(color);
      const part = geometry.index ? geometry.toNonIndexed() : geometry;
      const count = part.getAttribute('position').count;

      const fill = (values: readonly number[]) =>
        new three.Float32BufferAttribute(
          Array.from({ length: count }).flatMap(() => values),
          values.length,
        );

      return part
        .setAttribute('color', fill([r, g, b]))
        .setAttribute('place', fill(at));
    });

    return createSolid(mergeGeometries(painted), materials);
  };

  /** From one corner to the opposite one. */
  const createBox = (
    [x1, y1, z1]: [number, number, number],
    [x2, y2, z2]: [number, number, number],
  ) =>
    new three.BoxGeometry(x2 - x1, y2 - y1, z2 - z1).translate(
      (x1 + x2) / 2,
      (y1 + y2) / 2,
      (z1 + z2) / 2,
    );

  /**
   * Around a rectangle: `width` inwards from its edge, from `y1` to `y2`. A door
   * has no part at the bottom.
   */
  const createFrame = (
    { bottom, left, right, top }: Rectangle,
    width: number,
    [y1, y2]: [number, number],
    hasBottom = true,
  ) => {
    const inner = { left: left + width, right: right - width };

    return [
      createBox([left, y1, bottom], [inner.left, y2, top]),
      createBox([inner.right, y1, bottom], [right, y2, top]),
      createBox([inner.left, y1, top - width], [inner.right, y2, top]),
      hasBottom
        ? createBox([inner.left, y1, bottom], [inner.right, y2, bottom + width])
        : undefined,
    ].filter((part) => part !== undefined);
  };

  /** A round one, along `y` at first. */
  const createRod = (radius: number, length: number) =>
    new three.CylinderGeometry(radius, radius, length, 16);

  /** A lever on a round plate and the keyhole below, `side` is where it's at. */
  const createDoorHandle = (x: number, y: number, side: -1 | 1): Part[] => {
    const { height, keyhole } = DOOR.handle;
    const createPlate = (z: number) =>
      createRod(0.026, 0.008).translate(x, y + side * 0.004, z);

    return [
      [colors.steel, createPlate(height)],
      [
        colors.steel,
        createRod(0.009, 0.05).translate(x, y + side * 0.025, height),
      ],
      [
        colors.steel,
        createRod(0.01, 0.13)
          .rotateZ(Math.PI / 2)
          .translate(x - 0.055, y + side * 0.05, height),
      ],
      [colors.steel, createPlate(height - keyhole)],
      [
        colors.hole,
        createBox(
          [x - 0.004, y - 0.001, height - keyhole - 0.012],
          [x + 0.004, y + 0.001, height - keyhole + 0.012],
        ).translate(0, side * 0.008, 0),
      ],
    ];
  };

  const createDoor = ({ depth, top }: Opening, width: number): LeafParts => {
    const { casing, handle, hinge, leaf, lining, rim, thickness } = DOOR;
    const face = depth / 2 + casing.thickness;

    const opening = { bottom: 0, left: 0, right: width, top };
    const outside = casing.width - lining;
    const around = {
      bottom: 0,
      left: -outside,
      right: width + outside,
      top: top + outside,
    };
    const frame = [
      createFrame(opening, lining, [-depth / 2, depth / 2], false),
      createFrame(around, casing.width, [depth / 2, face], false),
      createFrame(around, casing.width, [-face, -depth / 2], false),
    ].flat();

    // it lies on its frame, the hinge is in front of that
    const leafWidth = width - leaf.width;
    const leafHeight = top - leaf.height;
    const { distance, fromTop } = hinge;
    const hinges = [leafHeight - fromTop, leafHeight - fromTop - distance].map(
      (z) =>
        createRod(hinge.radius, hinge.height)
          .rotateX(Math.PI / 2)
          .translate(-hinge.radius, 0, z),
    );

    return {
      frame: frame.map((part): Part => [colors.frame, part]),
      leaf: [
        [
          colors.door,
          createBox([0, -rim.thickness, 0], [leafWidth, 0, leafHeight]),
        ],
        [
          colors.door,
          createBox(
            [rim.inset, -thickness, 0],
            [leafWidth - rim.inset, -rim.thickness, leafHeight - rim.inset],
          ),
        ],
        ...hinges.map((part): Part => [colors.steel, part]),
        ...createDoorHandle(leafWidth - handle.toEdge, 0, 1),
        ...createDoorHandle(leafWidth - handle.toEdge, -thickness, -1),
      ],
      // just above the floor
      place: [leaf.width / 2, face + rim.thickness, 0.008],
    };
  };

  const createWindow = ({ bottom, top }: Opening, width: number): LeafParts => {
    const { frame, handle, outside, sash } = WINDOW;

    const height = top - bottom - 2 * sash.inset;
    const sashWidth = width - 2 * sash.inset;
    const outline = { bottom: 0, left: 0, right: sashWidth, top: height };

    const x = sashWidth - sash.width / 2;
    // in the middle, or as high as at a door if it goes down to the floor
    const z = bottom < 0.3 ? handle.height - bottom : height / 2;

    // white inside, dark outside
    const createTwoColored = (
      rectangle: Rectangle,
      thickness: number,
      [y1, y2]: [number, number],
    ): Part[] => [
      ...createFrame(rectangle, thickness, [y1, y1 + outside]).map(
        (part): Part => [colors.frameOutside, part],
      ),
      ...createFrame(rectangle, thickness, [y1 + outside, y2]).map(
        (part): Part => [colors.frame, part],
      ),
    ];

    const glass = new three.Mesh(
      new three.PlaneGeometry(
        sashWidth - 2 * sash.width,
        height - 2 * sash.width,
      )
        .rotateX(Math.PI / 2)
        .translate(sashWidth / 2, -sash.depth / 2, height / 2),
      pane,
    );
    // behind it, there may be a wall made of glass
    glass.renderOrder = 1;

    return {
      frame: createTwoColored(
        { bottom, left: 0, right: width, top },
        frame.width,
        [-frame.depth / 2, frame.depth / 2],
      ),
      glass,
      leaf: [
        ...createTwoColored(outline, sash.width, [-sash.depth, 0]),
        [
          colors.steel,
          createBox([x - 0.014, 0, z - 0.035], [x + 0.014, 0.01, z + 0.035]),
        ],
        [colors.steel, createRod(0.009, 0.045).translate(x, 0.022, z)],
        [
          colors.steel,
          createRod(0.009, handle.length)
            .rotateX(Math.PI / 2)
            .translate(x, 0.045, z - handle.length / 2 + 0.01),
        ],
      ],
      place: [sash.inset, frame.depth / 2 + 0.02, bottom + sash.inset],
    };
  };

  return (opening) => {
    const { angle, end, hinge, kind } = opening;
    const width = Math.hypot(end[0] - hinge[0], end[1] - hinge[1]);

    const parts =
      kind === 'door'
        ? createDoor(opening, width)
        : createWindow(opening, width);

    // glass if the wall around it is
    const middle: Point = [(hinge[0] + end[0]) / 2, (hinge[1] + end[1]) / 2];
    const leaf = createParts(parts.leaf, middle);
    leaf.position.set(...parts.place);
    if (parts.glass) leaf.add(parts.glass);

    const whole = new three.Group();
    whole.add(createParts(parts.frame, middle), leaf);
    whole.position.set(...hinge, 0);
    whole.rotation.z = Math.atan2(end[1] - hinge[1], end[0] - hinge[0]);
    // the other way round if it opens to the other side
    if (angle < 0) whole.scale.y = -1;

    return { leaf, whole };
  };
};
