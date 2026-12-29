import type {
  BufferGeometry,
  Group,
  MeshLambertNodeMaterial,
  MeshLambertNodeMaterialParameters,
  Node,
  Object3D,
  Vector2,
  Vector3,
} from 'three/webgpu';

import floorPlanSTL from '../../../common/assets/floor-plan/floor-plan_no_ceilings.stl';
import closedFloorPlanSTL from '../../../common/assets/floor-plan/floor-plan_with_ceilings.stl';
import { Person, personColors } from '../../hooks/use-people.js';
import { RoomName } from '../../state/navigation.js';
import { LampOnMap, loadLamps } from './map-lamps.js';
import { createSun, loadDaylight, SunOnMap } from './map-light.js';
import { Opening, openings } from './map-openings.js';
import { getCenter, MapRoom, mapRooms, Point } from './map-rooms.js';
import { handleTrackpad } from './map-trackpad.js';

/**
 * The outer walls in the model (in m, `x` to the right, `y` to the back), each
 * with the direction it faces outside. Where two meet, the corner is part of
 * both. Outside, it doesn't matter how far they go.
 */
const outerWalls = [
  // with the entry door, and around the bathrooms and the storage room
  { facing: [0, -1], max: [5.7, 0.33], min: [-1, -1] },
  { facing: [1, 0], max: [6, 1.8], min: [5.25, -1] },
  { facing: [0, -1], max: [7.1, 1.97], min: [5.25, 1.4] },
  { facing: [1, 0], max: [8, 8.87], min: [6.74, 1.6] },
  // the living room, with the walls of its balcony
  { facing: [0, -1], max: [15, 9.4], min: [6.74, 8.6] },
  { facing: [1, 0], max: [15, 14], min: [12.38, 8.6] },
  { facing: [0, 1], max: [15, 15], min: [-1, 13.3] },
  // the windows at the other side
  { facing: [-1, 0], max: [0.41, 14], min: [-1, -1] },
] as const;

const WALL_HEIGHT = 2.75;

// a wall is gone once it's seen from at least this far outside (the sine of
// the angle)
const GONE_ANGLE = 0.3;

/** How often the plan turns by itself, per minute. */
const ROTATION_SPEED = 0.5;

const PERSON_HEIGHT = 1.7;

const PERSON_RADIUS = 0.2;

// of the ground where someone is
const OCCUPIED_COLOR = '#34c759';

// one above the other and above the floor, not to be mixed up with it
const groundHeights = { area: 0.04, room: 0.02 };

// a finger moving further than that (in px) turns the map, it's no press
const PRESS_TOLERANCE = 5;

// how far from a label (in px) a press still counts for it
const LABEL_REACH = 8;

// from how far above a room is looked at, the angle to straight down
const ROOM_ANGLE = 35;

// how much of the way is left out in each frame, so it gets slower at its end
const SPEED = 0.15;

/** Someone on the map, a bit transparent if no camera sees them. */
export type PersonOnMap = Pick<Person, 'kind'> & {
  canBePressed: boolean;
  isSeen: boolean;
  key: string;
  label: string;
  place: Point;
};

export type RoomOnMap = {
  isOccupied: boolean;
  label: string;
  name: RoomName;
  occupiedAreas: string[];
};

/** What covers the map at its edges, in px. */
export type Insets = { bottom: number; left: number };

/** A place in the model, in m. */
export type Place = readonly [x: number, y: number, height: number];

/** What's on the map: the state of `openings` is in the same order as they are. */
export type ShownOnMap = {
  areOpen: boolean[];
  /** Only those which are on. */
  lamps: LampOnMap[];
  people: PersonOnMap[];
  rooms: RoomOnMap[];
  sun: SunOnMap;
};

const colors = {
  cut: '#8e8e93',
  floor: '#e3cfb4',
  frame: '#ffffff',
  glass: '#a8d4ff',
  wall: '#ffffff',
};

// How flat it can be looked at (0 is from above): never from below the floor, and
// less so from close by, where the walls of a room hide what's in it.
const MAX_POLAR_ANGLE = { far: 80, near: 45 };

// then a room fills the screen, in m
const MIN_DISTANCE = 6;

// of what turns, in m
const LEAF_THICKNESS = 0.04;
const FRAME_WIDTH = 0.07;

const loadThree = () =>
  Promise.all([
    import(/* webpackChunkName: "three" */ 'three/webgpu'),
    import(/* webpackChunkName: "three" */ 'three/tsl'),
    import(
      /* webpackChunkName: "three-mapcontrols" */ 'three/addons/controls/MapControls.js'
    ),
    import(
      /* webpackChunkName: "three-stlloader" */ 'three/addons/loaders/STLLoader.js'
    ),
  ]);

export type MapScene = {
  /** Keeps an element at a place on the map, until what it returns is called. */
  addLabel: (label: HTMLElement, place: Place) => () => void;
  /** Flies to a room, or to where all of the map is seen. */
  focus: (room?: RoomName) => void;
  remove: () => void;
  /** Keeps clear of what covers the map. */
  setInsets: (insets: Insets) => void;
  update: (shown: ShownOnMap) => void;
};

/**
 * Shows the map in an element, with its rooms and the people in there. It's
 * turned by hand, or by itself.
 */
export const showMap = async (
  element: HTMLElement,
  {
    isRotating = false,
    onPersonClick,
    onRoomClick,
    onTurn,
  }: {
    isRotating?: boolean;
    onPersonClick?: (key: string) => void;
    /** Without a name for a press next to the rooms. */
    onRoomClick?: (name?: RoomName) => void;
    /** Whether it was turned, moved or zoomed by hand since the last flight. */
    onTurn?: (isTurned: boolean) => void;
  },
): Promise<MapScene> => {
  const [three, tsl, { MapControls }, { STLLoader }] = await loadThree();

  const loader = new STLLoader();
  const [geometry, closedGeometry, getDaylight, lampLight] = await Promise.all([
    loader.loadAsync(floorPlanSTL),
    loader.loadAsync(closedFloorPlanSTL),
    loadDaylight(three, tsl),
    loadLamps(three, tsl),
  ]);
  geometry.computeBoundingSphere();
  const { center, radius } = geometry.boundingSphere ?? new three.Sphere();

  // everything in here is placed as in the model, whose height is `z`
  const plan = new three.Group();
  plan.position.copy(center).negate();

  const scene = new three.Scene();
  scene.add(new three.Group().add(plan).rotateX(-Math.PI / 2));
  plan.updateWorldMatrix(true, false);

  /**
   * LIGHT
   */

  const { setSun, updateShadows } = createSun(three, plan, center);

  // also for what isn't placed directly in the plan
  const toPlan = tsl.uniform(plan.matrixWorld.clone().invert());
  const surface = [
    toPlan.mul(tsl.vec4(tsl.positionWorld, 1)).xyz,
    toPlan.mul(tsl.vec4(tsl.normalWorld, 0)).xyz,
  ] as const;
  const daylight = getDaylight(...surface);
  const lamplight = lampLight.getLampLight(...surface);

  // What all things are made of. The light of the sky comes from everywhere, but
  // less of it gets to some places. That of the lamps is added to it.
  const createMaterial = (
    color: Node<'color'>,
    parameters?: MeshLambertNodeMaterialParameters,
  ) => {
    const material = new three.MeshLambertNodeMaterial(parameters);
    material.colorNode = color;
    material.aoNode = daylight;
    material.emissiveNode = color.rgb.mul(lamplight);

    return material;
  };

  /**
   * WALLS
   */

  // `height`: up to where a wall is shown
  const walls = outerWalls.map((wall) => ({
    ...wall,
    height: tsl.uniform(WALL_HEIGHT),
  }));

  // whether a point of the model is in a part of a wall which isn't shown
  const { x, y, z } = tsl
    .varying(tsl.positionGeometry)
    // not beyond the edge of a triangle, where there may be no wall
    .setInterpolation(
      three.InterpolationSamplingType.PERSPECTIVE,
      three.InterpolationSamplingMode.CENTROID,
    );
  let isCut: Node<'bool'> = tsl.bool(false);

  for (const { height, max, min } of walls) {
    isCut = isCut.or(
      x
        .greaterThan(min[0])
        .and(x.lessThan(max[0]))
        .and(y.greaterThan(min[1]))
        .and(y.lessThan(max[1]))
        .and(z.greaterThan(height)),
    );
  }

  const material = createMaterial(
    // where a wall was cut, its inside is seen
    tsl.frontFacing.select(
      z.lessThan(0.01).select(tsl.color(colors.floor), tsl.color(colors.wall)),
      tsl.color(colors.cut),
    ),
    { side: three.DoubleSide },
  );
  material.maskNode = isCut.not();

  const flat = new three.Mesh(geometry, material);
  flat.receiveShadow = true;
  plan.add(flat);

  // not to be seen: with its ceilings, the sun only gets in by the windows
  const closedFlat = new three.Mesh(
    closedGeometry,
    new three.MeshBasicNodeMaterial({ colorWrite: false, depthWrite: false }),
  );
  closedFlat.castShadow = true;
  plan.add(closedFlat);

  /**
   * CAMERA
   */

  const camera = new three.PerspectiveCamera(35, 1, 0.1, 200);
  camera.position.set(0, 3, 2);

  // transparent: the background is the page's
  const renderer = new three.WebGPURenderer({ alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = three.NeutralToneMapping;
  await renderer.init();

  // the left button of a mouse moves the map, the right one turns it
  const controls = new MapControls(camera, renderer.domElement);
  controls.cursorStyle = 'grab';
  // on a touchscreen one finger turns it, two move and zoom it
  controls.touches.ONE = three.TOUCH.ROTATE;
  controls.touches.TWO = three.TOUCH.DOLLY_PAN;
  // it glides on for a moment
  controls.enableDamping = !isRotating;
  controls.dampingFactor = 0.15;
  controls.enabled = !isRotating;
  controls.autoRotate = isRotating;
  controls.autoRotateSpeed = ROTATION_SPEED;
  controls.minDistance = MIN_DISTANCE;
  // towards the fingers, not the middle
  controls.zoomToCursor = true;
  controls.maxTargetRadius = radius;

  const limitAngle = () => {
    controls.maxPolarAngle = three.MathUtils.degToRad(
      three.MathUtils.mapLinear(
        controls.getDistance(),
        controls.minDistance,
        controls.maxDistance,
        MAX_POLAR_ANGLE.near,
        MAX_POLAR_ANGLE.far,
      ),
    );
  };
  controls.addEventListener('change', limitAngle);

  /**
   * FLIGHT to what's to be seen, until a finger takes over
   */

  let insets: Insets = { bottom: 0, left: 0 };
  let focused: RoomName | undefined;
  let isTurned = false;

  // `offset`: how far the middle of the map is from that of the screen, in px
  type View = { offset: Vector2; position: Vector3; target: Vector3 };
  let goal: View | undefined;

  // from how far away a sphere fits into what isn't covered
  const getFittingDistance = (sphereRadius: number) => {
    const { clientHeight, clientWidth } = element;
    const { bottom, left } = insets;

    const free = Math.min(clientHeight - bottom, clientWidth - left);
    const slope =
      Math.tan(three.MathUtils.degToRad(camera.fov / 2)) *
      Math.min(1, free / clientHeight);

    return sphereRadius / Math.sin(Math.atan(slope));
  };

  // all of the flat, or a room as seen from the side where the camera is
  const getView = (): View => {
    const { bottom, left } = insets;
    const offset = new three.Vector2(-left / 2, bottom / 2);

    const room = focused && mapRooms[focused];
    if (!room) {
      return {
        offset,
        position: new three.Vector3(0, 3, 2).setLength(controls.maxDistance),
        target: new three.Vector3(),
      };
    }

    const target = plan.localToWorld(
      new three.Vector3(...getCenter(room), WALL_HEIGHT / 2),
    );
    const outline = new three.Box2().setFromPoints(
      room.outline.map((point) => new three.Vector2(...point)),
    );
    const distance = getFittingDistance(
      outline.getSize(new three.Vector2()).length() / 2,
    );
    const direction = new three.Spherical(
      three.MathUtils.clamp(
        distance,
        controls.minDistance,
        controls.maxDistance,
      ),
      three.MathUtils.degToRad(ROOM_ANGLE),
      controls.getAzimuthalAngle(),
    );

    return {
      offset,
      position: new three.Vector3().setFromSpherical(direction).add(target),
      target,
    };
  };

  const setOffset = ({ x: offsetX, y: offsetY }: Vector2) => {
    const { clientHeight, clientWidth } = element;

    camera.setViewOffset(
      clientWidth,
      clientHeight,
      offsetX,
      offsetY,
      clientWidth,
      clientHeight,
    );
  };

  const shownOffset = new three.Vector2();

  const setTurned = (next: boolean) => {
    if (next !== isTurned) onTurn?.(next);
    isTurned = next;
  };

  // while there is a finger on it, or a button of the mouse is held
  let isHeld = false;

  // `share` is how much it gets closer, 1 to be there at once
  const fly = (share: number) => {
    if (!goal) return false;
    if (isHeld) return true;

    const lastPosition = camera.position.clone();
    const lastOffset = shownOffset.clone();

    setOffset(shownOffset.lerp(goal.offset, share));
    // what covers the map also counts after it was turned by hand
    if (!isTurned) {
      camera.position.lerp(goal.position, share);
      controls.target.lerp(goal.target, share);
      controls.update();
    }

    const isMoving =
      camera.position.distanceTo(lastPosition) > 0.001 ||
      shownOffset.distanceTo(lastOffset) > 0.1;
    if (!isMoving || share === 1) goal = undefined;

    return isMoving;
  };

  // a press only pauses the flight, anything else ends it
  controls.addEventListener('start', () => {
    isHeld = true;
  });
  controls.addEventListener('change', () => {
    if (isHeld) setTurned(true);
  });
  controls.addEventListener('end', () => {
    // it may just have come closer
    controls.update();
    isHeld = false;
  });

  // as by the controls, but a trackpad glides on by itself
  const moveControls = (move: () => void) => {
    isHeld = true;
    controls.enableDamping = false;
    move();
    controls.enableDamping = true;
    isHeld = false;
  };

  if (!isRotating) {
    handleTrackpad(renderer.domElement, {
      onMove: (moveX, moveY) => {
        moveControls(() => controls.pan(moveX, moveY));
      },
      onTurn: (moveX, moveY) => {
        // all of the height is once around, as for the controls
        const angle = (2 * Math.PI) / element.clientHeight;
        moveControls(() => {
          controls.rotateLeft(moveX * angle);
          controls.rotateUp(moveY * angle);
        });
      },
    });
  }

  // Seen from outside, a wall hides what's behind it: the more it faces the
  // camera, the lower it is.
  const cutWalls = () => {
    const position = plan.worldToLocal(camera.position.clone());

    for (const { facing, height, max, min } of walls) {
      const middle = new three.Vector3(
        (min[0] + max[0]) / 2,
        (min[1] + max[1]) / 2,
        WALL_HEIGHT / 2,
      );
      const angle = position
        .clone()
        .sub(middle)
        .normalize()
        .dot(new three.Vector3(...facing, 0));

      height.value =
        WALL_HEIGHT * (1 - three.MathUtils.clamp(angle / GONE_ANGLE, 0, 1));
    }
  };

  /**
   * LABELS, which belong to a place on the map
   */

  const labels = new Map<HTMLElement, Object3D>();

  const addLabel = (
    label: HTMLElement,
    parent: Object3D,
    [x_, y_, height]: Place,
  ) => {
    const place = new three.Object3D();
    place.position.set(x_, y_, height);
    parent.add(place);

    labels.set(label, place);
  };

  const removeLabel = (label: HTMLElement) => {
    labels.get(label)?.removeFromParent();
    labels.delete(label);
  };

  const placeLabels = () => {
    const { clientHeight, clientWidth } = element;

    for (const [label, object] of labels) {
      const place = object
        .getWorldPosition(new three.Vector3())
        .project(camera);

      label.style.left = `${((place.x + 1) / 2) * clientWidth}px`;
      label.style.top = `${((1 - place.y) / 2) * clientHeight}px`;
    }
  };

  /**
   * ROOMS
   */

  // the ground of a room or a part of it, only to be seen if someone is there
  const createGround = (
    kind: keyof typeof groundHeights,
    outline: readonly Point[],
  ) => {
    const shape = new three.Shape(
      outline.map(([x_, y_]) => new three.Vector2(x_, y_)),
    );
    const ground = new three.Mesh(
      new three.ShapeGeometry(shape),
      new three.MeshBasicNodeMaterial({
        color: OCCUPIED_COLOR,
        opacity: 0.7,
        transparent: true,
      }),
    );
    ground.position.z = groundHeights[kind];
    ground.visible = false;
    plan.add(ground);

    return ground;
  };

  const createRoom = (name: RoomName, room: MapRoom) => {
    const label = document.createElement('button');
    label.className = 'map-room';
    label.type = 'button';
    label.disabled = !onRoomClick;
    label.addEventListener('click', () => onRoomClick?.(name));

    addLabel(label, plan, [...getCenter(room), 0]);
    element.append(label);

    return {
      areas: Object.entries(room.areas ?? {}).map(
        ([area, outline]) => [area, createGround('area', outline)] as const,
      ),
      ground: createGround('room', room.outline),
      label,
      name,
    };
  };

  const rooms = (Object.entries(mapRooms) as [RoomName, MapRoom][]).map(
    ([name, room]) => createRoom(name, room),
  );

  const setRooms = (shown: RoomOnMap[]) => {
    for (const { areas, ground, label, name } of rooms) {
      const room = shown.find((other) => other.name === name);

      label.textContent = room?.label ?? '';
      ground.visible = room?.isOccupied ?? false;
      for (const [area, areaGround] of areas) {
        areaGround.visible = room?.occupiedAreas.includes(area) ?? false;
      }
    }
  };

  // Also through walls: they are in the way more often than meant.
  const getRoomAt = ({ offsetX, offsetY }: MouseEvent) => {
    const { clientHeight, clientWidth } = renderer.domElement;

    const raycaster = new three.Raycaster();
    raycaster.setFromCamera(
      new three.Vector2(
        (offsetX / clientWidth) * 2 - 1,
        1 - (offsetY / clientHeight) * 2,
      ),
      camera,
    );

    return rooms.find(
      ({ ground }) => raycaster.intersectObject(ground).length > 0,
    )?.name;
  };

  // what a press is meant for, as labels are too small to be hit
  const getLabelAt = ({ clientX, clientY }: MouseEvent) => {
    const distances = Array.from(labels.keys())
      .filter((label) => label.matches('button:enabled:not(.map-room)'))
      .map((label) => {
        const { bottom, left, right, top } = label.getBoundingClientRect();
        const distance = Math.hypot(
          Math.max(left - clientX, 0, clientX - right),
          Math.max(top - clientY, 0, clientY - bottom),
        );

        return { distance, label };
      })
      .filter(({ distance }) => distance < LABEL_REACH)
      .toSorted((a, b) => a.distance - b.distance);

    return distances.at(0)?.label;
  };

  if (onRoomClick) {
    let pressed = { x: 0, y: 0 };
    const { domElement } = renderer;

    domElement.addEventListener('pointerdown', (event) => {
      pressed = { x: event.clientX, y: event.clientY };
    });
    domElement.addEventListener('click', (event) => {
      const distance = Math.hypot(
        event.clientX - pressed.x,
        event.clientY - pressed.y,
      );
      if (distance > PRESS_TOLERANCE) return;

      const label = getLabelAt(event);
      if (label) label.click();
      else onRoomClick(getRoomAt(event));
    });
  }

  /**
   * PEOPLE
   */

  // standing at 0
  const figure = new three.CapsuleGeometry(
    PERSON_RADIUS,
    PERSON_HEIGHT - 2 * PERSON_RADIUS,
  )
    .rotateX(Math.PI / 2)
    .translate(0, 0, PERSON_HEIGHT / 2);

  const createMarker = ({ canBePressed, key, place }: PersonOnMap) => {
    // it may only turn out later who someone is
    const color = new three.Color();
    const figureMaterial = createMaterial(tsl.uniform(color), {
      transparent: true,
    });
    // also to be found in the dark
    figureMaterial.emissiveNode = tsl.uniform(color).mul(0.4);

    const mesh = new three.Mesh(figure, figureMaterial);
    const target = new three.Vector3(...place, 0);
    mesh.position.copy(target);
    plan.add(mesh);

    const name = document.createElement('button');
    name.className = 'map-person';
    name.type = 'button';
    name.disabled = !canBePressed || !onPersonClick;
    name.addEventListener('click', () => onPersonClick?.(key));
    // above their head
    addLabel(name, mesh, [0, 0, PERSON_HEIGHT + 0.15]);
    element.append(name);

    return { color, mesh, name, target };
  };

  const markers = new Map<string, ReturnType<typeof createMarker>>();

  const setPeople = (people: PersonOnMap[]) => {
    for (const [key, { mesh, name }] of markers) {
      if (people.some((person) => person.key === key)) continue;

      mesh.removeFromParent();
      mesh.material.dispose();
      removeLabel(name);
      name.remove();
      markers.delete(key);
    }

    for (const person of people) {
      const marker = markers.get(person.key) ?? createMarker(person);
      markers.set(person.key, marker);

      marker.color.set(personColors[person.kind]);
      marker.mesh.material.opacity = person.isSeen ? 1 : 0.4;
      marker.target.set(...person.place, 0);
      marker.name.textContent = person.label;
      marker.name.toggleAttribute('data-out-of-sight', !person.isSeen);
    }
  };

  /**
   * DOORS AND WINDOWS
   */

  const isInWall = (
    [x_, y_]: Point,
    { max, min }: (typeof outerWalls)[number],
  ) => x_ > min[0] && x_ < max[0] && y_ > min[1] && y_ < max[1];

  // drawn as if it was closed, along `x` from its hinge on
  const createLeaf = ({ bottom, end, hinge, kind, top }: Opening): Group => {
    const width = Math.hypot(end[0] - hinge[0], end[1] - hinge[1]);
    const height = top - bottom;

    const shape = new three.Shape()
      .lineTo(width, 0)
      .lineTo(width, height)
      .lineTo(0, height);

    const leaf = new three.Group();
    const addPart = (
      partGeometry: BufferGeometry,
      partMaterial: MeshLambertNodeMaterial,
    ) => {
      // the shape is flat on the ground at first
      const part = new three.Mesh(
        partGeometry.rotateX(Math.PI / 2).translate(0, 0, bottom),
        partMaterial,
      );
      leaf.add(part);

      // only as much of it as of the wall it's in
      const wall = walls.find((outerWall) => isInWall(hinge, outerWall));
      if (wall) {
        partMaterial.maskNode = tsl.positionGeometry.z.lessThan(wall.height);
      }

      return part;
    };

    if (kind === 'window') {
      const pane = new three.PlaneGeometry(width, height).translate(
        width / 2,
        height / 2,
        0,
      );
      addPart(
        pane,
        createMaterial(tsl.color(colors.glass), {
          depthWrite: false,
          opacity: 0.25,
          side: three.DoubleSide,
          transparent: true,
        }),
      );

      shape.holes.push(
        new three.Path()
          .moveTo(FRAME_WIDTH, FRAME_WIDTH)
          .lineTo(FRAME_WIDTH, height - FRAME_WIDTH)
          .lineTo(width - FRAME_WIDTH, height - FRAME_WIDTH)
          .lineTo(width - FRAME_WIDTH, FRAME_WIDTH),
      );
    }

    const frame = addPart(
      new three.ExtrudeGeometry(shape, {
        bevelEnabled: false,
        depth: LEAF_THICKNESS,
      }).translate(0, 0, -LEAF_THICKNESS / 2),
      createMaterial(tsl.color(colors.frame)),
    );
    frame.castShadow = true;
    frame.receiveShadow = true;

    return leaf;
  };

  const leaves = openings.map((opening) => {
    const { end, hinge } = opening;
    const closedAngle = Math.atan2(end[1] - hinge[1], end[0] - hinge[0]);

    const leaf = createLeaf(opening);
    leaf.position.set(...hinge, 0);
    leaf.rotation.z = closedAngle;
    plan.add(leaf);

    return { closedAngle, leaf, opening, targetAngle: closedAngle };
  });

  const setOpen = (areOpen: boolean[]) => {
    for (const [index, leaf] of leaves.entries()) {
      leaf.targetAngle =
        leaf.closedAngle +
        (areOpen[index] ? three.MathUtils.degToRad(leaf.opening.angle) : 0);
    }
  };

  const moveLeaves = () => {
    let isMoving = false;

    for (const { leaf, targetAngle } of leaves) {
      const angle = targetAngle - leaf.rotation.z;
      if (Math.abs(angle) < 0.01) continue;

      leaf.rotation.z += angle * SPEED;
      isMoving = true;
    }

    if (isMoving) updateShadows();

    return isMoving;
  };

  /**
   * RENDERING, only as something has changed
   */

  const render = () => {
    cutWalls();
    renderer.render(scene, camera);
    placeLabels();
  };

  // people don't jump to where they are seen next
  const movePeople = () => {
    let isMoving = false;

    for (const { mesh, target } of markers.values()) {
      if (mesh.position.distanceTo(target) < 0.01) continue;

      mesh.position.lerp(target, SPEED);
      isMoving = true;
    }

    return isMoving;
  };

  let frame: number | undefined;
  let lastTime: number | undefined;

  const animate = (time: number) => {
    const isMoving = [fly(SPEED), movePeople(), moveLeaves()].some(Boolean);
    const isGliding = controls.update((time - (lastTime ?? time)) / 1000);
    lastTime = time;

    render();
    frame =
      isMoving || isGliding || isRotating
        ? requestAnimationFrame(animate)
        : undefined;
  };

  if (isRotating) frame = requestAnimationFrame(animate);

  const requestRender = () => {
    frame ??= requestAnimationFrame(animate);
  };
  controls.addEventListener('change', requestRender);

  let lastSun: SunOnMap | undefined;
  let lastLamps = '';
  const update = ({
    areOpen,
    lamps,
    people,
    rooms: shownRooms,
    sun,
  }: ShownOnMap) => {
    setOpen(areOpen);
    setPeople(people);
    setRooms(shownRooms);
    if (
      sun.azimuth !== lastSun?.azimuth ||
      sun.elevation !== lastSun.elevation
    ) {
      setSun(sun);
      lampLight.setSun(sun);
    }
    lastSun = sun;

    const shownLamps = JSON.stringify(lamps);
    if (shownLamps !== lastLamps) lampLight.setLamps(lamps);
    lastLamps = shownLamps;

    requestRender();
  };

  // after what's to be seen, or how much room there is for it, has changed
  const aim = () => {
    controls.maxDistance = getFittingDistance(radius);
    limitAngle();

    goal = getView();
    requestRender();
  };

  const focus = (room?: RoomName) => {
    focused = room;
    // it's told by what covers the map, and would only be in the way
    for (const { label, name } of rooms) label.hidden = name === room;

    setTurned(false);
    aim();
  };

  let areInsetsKnown = false;
  // what covers more than half of it is to be read, not to look at the map
  const setInsets = ({ bottom, left }: Insets) => {
    insets = { bottom: Math.min(bottom, element.clientHeight / 2), left };
    aim();
    // at first, nothing was seen yet
    if (!areInsetsKnown) fly(1);
    areInsetsKnown = true;
  };

  let isFitted = false;
  const resizeObserver = new ResizeObserver(() => {
    const { clientHeight, clientWidth } = element;
    if (!clientHeight || !clientWidth) return;

    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    setOffset(shownOffset);

    renderer.setPixelRatio(devicePixelRatio);
    renderer.setSize(clientWidth, clientHeight);

    aim();
    // turning by itself, it doesn't fly
    if (!isFitted || isRotating) fly(1);
    isFitted = true;

    render();
  });
  resizeObserver.observe(element);

  element.append(renderer.domElement);

  const remove = () => {
    if (frame) cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    controls.dispose();
    element.replaceChildren();
    renderer.dispose();

    plan.traverse((object) => {
      if (!(object instanceof three.Mesh)) return;

      object.geometry.dispose();
      object.material.dispose();
    });
  };

  return {
    addLabel: (label, place) => {
      addLabel(label, plan, place);
      requestRender();

      return () => removeLabel(label);
    },
    focus,
    remove,
    setInsets,
    update,
  };
};
