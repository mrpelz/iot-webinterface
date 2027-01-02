import type { Material, Vector3 } from 'three/webgpu';

import floorPlanSTL from '../../../common/assets/floor-plan/floor-plan_no_ceilings.stl';
import closedFloorPlanSTL from '../../../common/assets/floor-plan/floor-plan_with_ceilings.stl';
import { Person } from '../../hooks/use-people.js';
import { RoomName } from '../../state/navigation.js';
import { withTimeout } from '../../util/timeout.js';
import { LampOnMap, loadLamps } from './map-lamps.js';
import { createLeaves } from './map-leaves.js';
import { createSun, loadDaylight, SunOnMap, Three } from './map-light.js';
import { openings } from './map-openings.js';
import { createScreens, outsideOutlines } from './map-outside.js';
import { Figure, loadFigures, PERSON_HEIGHT } from './map-people.js';
import { getCenter, MapRoom, mapRooms, Point } from './map-rooms.js';
import { CreateMaterial, createSolids, WALL_HEIGHT } from './map-solid.js';
import { createSurfaces } from './map-surfaces.js';
import { handleTrackpad } from './map-trackpad.js';

/** How often the plan turns by itself, per minute. */
const ROTATION_SPEED = 0.5;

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
  isSeen: boolean;
  key: string;
  place: Point;
};

/** Someone in the model, and where they go. */
type Marker = Figure & { target: Vector3 };

export type RoomOnMap = {
  isOccupied: boolean;
  label: string;
  name: RoomName;
  occupiedAreas: string[];
};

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

const GLASS_COLOR = '#eaf4ff';

// How flat it can be looked at (0 is from above): never from below the floor, and
// less so from close by, where the walls of a room hide what's in it.
const MAX_POLAR_ANGLE = { far: 80, near: 45 };

// how far in front of the inside of a wall its cut is, in m
const CUT_DEPTH = 0.3;

// then a room fills the screen, in m
const MIN_DISTANCE = 6;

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
    import(
      /* webpackChunkName: "three-gltfloader" */ 'three/addons/loaders/GLTFLoader.js'
    ),
    import(
      /* webpackChunkName: "three-geometry" */ 'three/addons/utils/BufferGeometryUtils.js'
    ),
  ]);

// how long a renderer may take to start
const RENDERER_TIME = 5000;

let hasLeftWebGPU = false;

/**
 * WebGPU doesn't work everywhere it seems to, e.g. not in each WebView on
 * Android: once a map has failed, the next ones are left to WebGL.
 */
export const leaveWebGPU = (): void => {
  hasLeftWebGPU = true;
};

const createRenderer = async (
  three: Three,
  onLost: (reason: Error) => void,
) => {
  const renderer = new three.WebGPURenderer({
    // transparent: the background is the page's
    alpha: true,
    antialias: true,
    forceWebGL: hasLeftWebGPU,
  });

  // e.g. as the system needs the memory of the graphics chip
  renderer.onDeviceLost = ({ api, message }) =>
    onLost(new Error(`${api}: ${message}`));

  try {
    await withTimeout(renderer.init(), RENDERER_TIME, 'renderer');
  } catch (error) {
    renderer.dispose();

    throw error;
  }

  return renderer;
};

/**
 * Gets the largest part of what the map needs, so it's shown sooner later. (Its
 * files are kept by the service worker.)
 */
export const preloadMap = async (): Promise<void> => {
  try {
    await loadThree();
  } catch {
    // it's tried again with the map
  }
};

export type MapScene = {
  /**
   * Keeps an element at a place on the map, or above someone (by their `key`),
   * until what it returns is called.
   */
  addLabel: (label: HTMLElement, place: Place | string) => () => void;
  /** Flies to a room, or to where all of the map is seen. */
  focus: (room?: RoomName) => void;
  remove: () => void;
  /** Keeps clear of what covers the map at the bottom, in px. */
  setCoveredHeight: (height: number) => void;
  update: (shown: ShownOnMap) => void;
};

/**
 * Shows the map in an element, with its rooms and the people in there. It's
 * turned by hand, or by itself.
 */
export const showMap = async (
  element: HTMLElement,
  {
    isInteractive,
    isRotating = false,
    onLost,
    onRoomClick,
    onTurn,
  }: {
    /** Whether it can be turned, moved and zoomed by hand. */
    isInteractive: boolean;
    /** Whether it turns by itself. */
    isRotating?: boolean;
    /** Nothing can be drawn anymore, it has to be shown anew. */
    onLost: (reason: Error) => void;
    /** Without a name for a press next to the rooms. */
    onRoomClick?: (name?: RoomName) => void;
    /** Whether it was turned, moved or zoomed by hand since the last flight. */
    onTurn?: (isTurned: boolean) => void;
  },
): Promise<MapScene> => {
  const [
    three,
    tsl,
    { MapControls },
    { STLLoader },
    { GLTFLoader },
    { mergeGeometries },
  ] = await loadThree();

  const loader = new STLLoader();
  const [geometry, closedGeometry, getDaylight, lampLight, createFigure] =
    await Promise.all([
      loader.loadAsync(floorPlanSTL),
      loader.loadAsync(closedFloorPlanSTL),
      loadDaylight(three, tsl),
      loadLamps(three, tsl),
      loadFigures(three, tsl, new GLTFLoader()),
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
  const [spot, facing] = surface;

  // Where a solid wall ends at one of glass, its inside is seen. That is lit as
  // if there was a wall which faces the camera, so it looks like a clean cut.
  const isCut = tsl.frontFacing.not().and(spot.z.greaterThan(0.02));
  const viewer = toPlan.mul(tsl.vec4(tsl.cameraPosition, 1)).xyz;
  const toViewer = tsl.vec3(viewer.xy.sub(spot.xy).normalize(), 0);
  const lit = [
    spot.add(tsl.select(isCut, toViewer.mul(CUT_DEPTH), tsl.vec3(0))),
    tsl.select(isCut, toViewer, facing),
  ] as const;
  const daylight = getDaylight(...lit);
  const lamplight = lampLight.getLampLight(...lit);

  // What all things are made of. The light of the sky comes from everywhere, but
  // less of it gets to some places. That of the lamps is added to it.
  const createMaterial: CreateMaterial = (color, parameters) => {
    const material = new three.MeshLambertNodeMaterial(parameters);
    material.colorNode = color;
    material.aoNode = daylight;
    material.emissiveNode = color.rgb.mul(lamplight);

    return material;
  };

  const surfaces = createSurfaces(tsl, spot);
  const { createSolid, createSolidMaterials, setSeen } = createSolids(
    three,
    tsl,
    surface,
    surfaces.isAlwaysSolid,
    [
      ...Object.values(mapRooms).map(({ outline }) => outline),
      ...outsideOutlines,
    ],
    createMaterial,
  );

  /**
   * WALLS
   */

  plan.add(
    createSolid(
      geometry,
      createSolidMaterials(surfaces.color),
      // the one with ceilings does
      false,
    ),
  );

  plan.add(...createScreens(three, tsl, createMaterial));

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

  const renderer = await createRenderer(three, onLost);
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = three.NeutralToneMapping;

  const controls = new MapControls(camera, renderer.domElement);
  // the left button of a mouse turns the map, the right one moves it, with the
  // command key it's the other way around
  controls.mouseButtons.LEFT = three.MOUSE.ROTATE;
  controls.mouseButtons.RIGHT = three.MOUSE.PAN;
  controls.cursorStyle = 'grab';
  // on a touchscreen one finger turns it, two move and zoom it
  controls.touches.ONE = three.TOUCH.ROTATE;
  controls.touches.TWO = three.TOUCH.DOLLY_PAN;
  // it glides on for a moment
  controls.enableDamping = !isRotating;
  controls.dampingFactor = 0.15;
  controls.enabled = isInteractive;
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

  let coveredHeight = 0;
  let focused: RoomName | undefined;
  let isTurned = false;

  // `offset`: how far the middle of the map is above that of the screen, in px
  type View = { offset: number; position: Vector3; target: Vector3 };
  let goal: View | undefined;

  // from how far away a sphere fits into what isn't covered
  const getFittingDistance = (sphereRadius: number) => {
    const { clientHeight, clientWidth } = element;

    const free = Math.min(clientHeight - coveredHeight, clientWidth);
    const slope =
      Math.tan(three.MathUtils.degToRad(camera.fov / 2)) *
      Math.min(1, free / clientHeight);

    return sphereRadius / Math.sin(Math.atan(slope));
  };

  // all of the flat, or a room as seen from the side where the camera is
  const getView = (): View => {
    const offset = coveredHeight / 2;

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

  const setOffset = (offset: number) => {
    const { clientHeight, clientWidth } = element;

    camera.setViewOffset(
      clientWidth,
      clientHeight,
      0,
      offset,
      clientWidth,
      clientHeight,
    );
  };

  let shownOffset = 0;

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
    const lastOffset = shownOffset;

    shownOffset = three.MathUtils.lerp(shownOffset, goal.offset, share);
    setOffset(shownOffset);
    // what covers the map also counts after it was turned by hand
    if (!isTurned) {
      camera.position.lerp(goal.position, share);
      controls.target.lerp(goal.target, share);
      controls.update();
    }

    const isMoving =
      camera.position.distanceTo(lastPosition) > 0.001 ||
      Math.abs(shownOffset - lastOffset) > 0.1;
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

  if (isInteractive) {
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

  /**
   * LABELS, which belong to a place on the map
   */

  // where they are: at a place, or above someone
  const labels = new Map<HTMLElement, Place | string>();

  const markers = new Map<string, Marker>();

  const getLabelPlace = (place: Place | string) => {
    if (typeof place !== 'string') return new three.Vector3(...place);

    return markers
      .get(place)
      ?.figure.position.clone()
      .setZ(PERSON_HEIGHT + 0.15);
  };

  const placeLabels = () => {
    const { clientHeight, clientWidth } = element;

    for (const [label, at] of labels) {
      const place = getLabelPlace(at);
      if (!place) continue;

      plan.localToWorld(place).project(camera);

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

    labels.set(label, [...getCenter(room), 0]);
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
      .filter((label) => label.matches('button:not(.map-room)'))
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

    const onPress = (event: MouseEvent) => {
      const distance = Math.hypot(
        event.clientX - pressed.x,
        event.clientY - pressed.y,
      );
      if (distance > PRESS_TOLERANCE) return;

      const label = getLabelAt(event);
      if (label) label.click();
      else onRoomClick(getRoomAt(event));
    };

    // there is no click after two fingers, but both are told to be lifted
    let isOneFinger = true;
    domElement.addEventListener('pointerdown', (event) => {
      pressed = { x: event.clientX, y: event.clientY };
      isOneFinger = event.isPrimary;
    });
    domElement.addEventListener('pointerup', (event) => {
      if (event.pointerType === 'touch' && isOneFinger) onPress(event);
    });
    domElement.addEventListener('click', onPress);

    // iOS moves the page along with what's touched, `touch-action` or not. As
    // that is prevented, there is no click from a finger, either.
    for (const type of ['touchmove', 'touchend']) {
      domElement.addEventListener(
        type,
        (event) => {
          if (event.cancelable) event.preventDefault();
        },
        { passive: false },
      );
    }
  }

  /**
   * PEOPLE
   */

  const createMarker = ({ key, place }: PersonOnMap): Marker => {
    const person = createFigure(key, createMaterial);
    const target = new three.Vector3(...place, 0);
    person.figure.position.copy(target);
    plan.add(person.figure);

    return { ...person, target };
  };

  const setPeople = (people: PersonOnMap[]) => {
    for (const [key, { figure }] of markers) {
      if (people.some((person) => person.key === key)) continue;

      figure.removeFromParent();
      figure.traverse((part) => {
        if (part instanceof three.Mesh) (part.material as Material).dispose();
      });
      markers.delete(key);
    }

    for (const person of people) {
      const marker = markers.get(person.key) ?? createMarker(person);
      markers.set(person.key, marker);

      marker.setSeen(person.isSeen, person.kind);
      marker.target.set(...person.place, 0);
    }
  };

  /**
   * DOORS AND WINDOWS
   */

  // A pane reflects the sky, the more the flatter it's looked at. The sun may be
  // seen in it, too.
  const pane = new three.MeshPhongNodeMaterial({
    depthWrite: false,
    shininess: 400,
    side: three.DoubleSide,
    specular: '#ffffff',
    transparent: true,
  });
  pane.colorNode = tsl.color(GLASS_COLOR);
  pane.opacityNode = tsl.mix(
    0.12,
    0.8,
    tsl.normalView.dot(tsl.positionViewDirection).abs().oneMinus().pow(3),
  );

  const createLeaf = createLeaves(
    three,
    tsl,
    mergeGeometries,
    { createSolid, createSolidMaterials },
    pane,
  );

  const leaves = openings.map((opening) => {
    const { leaf, whole } = createLeaf(opening);
    plan.add(whole);

    return { leaf, opening, targetAngle: 0 };
  });

  const setOpen = (areOpen: boolean[]) => {
    for (const [index, leaf] of leaves.entries()) {
      leaf.targetAngle = areOpen[index]
        ? three.MathUtils.degToRad(Math.abs(leaf.opening.angle))
        : 0;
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

  const lastEye = new three.Vector3();
  let hasFocused = true;

  const render = () => {
    const eye = plan.worldToLocal(camera.position.clone());
    if (hasFocused || eye.distanceTo(lastEye) > 0.05) {
      setSeen(eye, focused && mapRooms[focused]?.outline);
      lastEye.copy(eye);
      hasFocused = false;
    }

    renderer.render(scene, camera);
    placeLabels();
  };

  // people don't jump to where they are seen next
  const movePeople = () => {
    let isMoving = false;

    for (const { fade, figure, target } of markers.values()) {
      if (fade()) isMoving = true;
      if (figure.position.distanceTo(target) < 0.01) continue;

      // looking to where they go
      const way = target.clone().sub(figure.position);
      figure.rotation.z = Math.atan2(way.x, -way.y);
      figure.position.lerp(target, SPEED);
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
    for (const { label, name } of rooms) {
      label.hidden = isInteractive && name === room;
    }
    hasFocused = true;

    setTurned(false);
    aim();
    // nobody sees the way there, and turning by itself, it would never arrive
    if (!isInteractive) fly(1);
  };

  let isCoverKnown = false;
  // what covers more than half of it is to be read, not to look at the map
  const setCoveredHeight = (height: number) => {
    coveredHeight = Math.min(height, element.clientHeight / 2);
    aim();
    // at first, nothing was seen yet
    if (!isCoverKnown) fly(1);
    isCoverKnown = true;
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
      labels.set(label, place);
      requestRender();

      return () => labels.delete(label);
    },
    focus,
    remove,
    setCoveredHeight,
    update,
  };
};
