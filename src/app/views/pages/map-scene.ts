import type {
  MeshLambertNodeMaterialParameters,
  Node,
  Object3D,
} from 'three/webgpu';

import floorPlanSTL from '../../../common/assets/floor-plan/floor-plan_no_ceilings.stl';
import closedFloorPlanSTL from '../../../common/assets/floor-plan/floor-plan_with_ceilings.stl';
import { Person } from '../../hooks/use-occupancy.js';
import { RoomName } from '../../state/navigation.js';
import { createSun, loadDaylight, SunOnMap } from './map-light.js';
import { getCenter, MapRoom, mapRooms, Point } from './map-rooms.js';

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

const personColors: Record<Person['kind'], string> = {
  guest: '#30d158',
  member: '#0a84ff',
  unknown: '#8e8e93',
};

// of the ground where someone is
const OCCUPIED_COLOR = '#34c759';

// one above the other and above the floor, not to be mixed up with it
const groundHeights = { area: 0.04, room: 0.02 };

// a finger moving further than that (in px) turns the map, it's no press
const PRESS_TOLERANCE = 5;

/** Someone on the map, a bit transparent if no camera sees them. */
export type PersonOnMap = Pick<Person, 'kind'> & {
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

export type ShownOnMap = {
  people: PersonOnMap[];
  rooms: RoomOnMap[];
  sun: SunOnMap;
};

const colors = {
  cut: '#8e8e93',
  floor: '#e3cfb4',
  wall: '#ffffff',
};

const loadThree = () =>
  Promise.all([
    import(/* webpackChunkName: "three" */ 'three/webgpu'),
    import(/* webpackChunkName: "three" */ 'three/tsl'),
    import(
      /* webpackChunkName: "three-orbitcontrols" */ 'three/addons/controls/OrbitControls.js'
    ),
    import(
      /* webpackChunkName: "three-stlloader" */ 'three/addons/loaders/STLLoader.js'
    ),
  ]);

/**
 * Shows the map in an element, with its rooms and the people in there. It's
 * turned by hand, or by itself.
 */
export const showMap = async (
  element: HTMLElement,
  {
    isRotating = false,
    onRoomClick,
  }: { isRotating?: boolean; onRoomClick?: (name: RoomName) => void },
): Promise<{
  remove: () => void;
  update: (shown: ShownOnMap) => void;
}> => {
  const [three, tsl, { OrbitControls }, { STLLoader }] = await loadThree();

  const loader = new STLLoader();
  const [geometry, closedGeometry, getDaylight] = await Promise.all([
    loader.loadAsync(floorPlanSTL),
    loader.loadAsync(closedFloorPlanSTL),
    loadDaylight(three, tsl),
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

  const { setSun } = createSun(three, plan, center);

  // also for what isn't placed directly in the plan
  const toPlan = tsl.uniform(plan.matrixWorld.clone().invert());
  const daylight = getDaylight(
    toPlan.mul(tsl.vec4(tsl.positionWorld, 1)).xyz,
    toPlan.mul(tsl.vec4(tsl.normalWorld, 0)).xyz,
  );

  // What all things are made of. The light of the sky comes from everywhere, but
  // less of it gets to some places.
  const createMaterial = (
    color: Node<'color'>,
    parameters?: MeshLambertNodeMaterialParameters,
  ) => {
    const material = new three.MeshLambertNodeMaterial(parameters);
    material.colorNode = color;
    material.aoNode = daylight;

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

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enabled = !isRotating;
  controls.autoRotate = isRotating;
  controls.autoRotateSpeed = ROTATION_SPEED;

  // from as far away as needed to see all of it, whatever the screen's shape
  const fitCamera = (aspect: number) => {
    const height = Math.tan(three.MathUtils.degToRad(camera.fov / 2));
    const angle = Math.atan(height * Math.min(1, aspect));

    camera.position.setLength(radius / Math.sin(angle));
    controls.update();
  };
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

  const addLabel = (label: HTMLElement, parent: Object3D, height: number) => {
    const place = new three.Object3D();
    place.position.z = height;
    parent.add(place);

    labels.set(label, place);
    element.append(label);
  };

  const removeLabel = (label: HTMLElement) => {
    label.remove();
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

    const middle = new three.Object3D();
    middle.position.set(...getCenter(room), 0);
    plan.add(middle);
    addLabel(label, middle, 0);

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
      const room = getRoomAt(event);

      if (room && distance < PRESS_TOLERANCE) onRoomClick(room);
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

  const createMarker = ({ place }: PersonOnMap) => {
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

    const name = document.createElement('span');
    name.className = 'map-person';
    // above their head
    addLabel(name, mesh, PERSON_HEIGHT + 0.15);

    return { color, mesh, name, target };
  };

  const markers = new Map<string, ReturnType<typeof createMarker>>();

  const setPeople = (people: PersonOnMap[]) => {
    for (const [key, { mesh, name }] of markers) {
      if (people.some((person) => person.key === key)) continue;

      mesh.removeFromParent();
      mesh.material.dispose();
      removeLabel(name);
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
   * RENDERING, only as something has changed
   */

  const render = () => {
    cutWalls();
    renderer.render(scene, camera);
    placeLabels();
  };
  if (!isRotating) controls.addEventListener('change', render);

  // people don't jump to where they are seen next
  const movePeople = () => {
    let isMoving = false;

    for (const { mesh, target } of markers.values()) {
      if (mesh.position.distanceTo(target) < 0.01) continue;

      mesh.position.lerp(target, 0.15);
      isMoving = true;
    }

    return isMoving;
  };

  let frame: number | undefined;
  let lastTime: number | undefined;

  const animate = (time: number) => {
    const isMoving = movePeople();
    if (isRotating) controls.update((time - (lastTime ?? time)) / 1000);
    lastTime = time;

    render();
    frame = isMoving || isRotating ? requestAnimationFrame(animate) : undefined;
  };

  if (isRotating) frame = requestAnimationFrame(animate);

  let lastSun: SunOnMap | undefined;
  const update = ({ people, rooms: shownRooms, sun }: ShownOnMap) => {
    setPeople(people);
    setRooms(shownRooms);
    if (
      sun.azimuth !== lastSun?.azimuth ||
      sun.elevation !== lastSun.elevation
    ) {
      setSun(sun);
    }
    lastSun = sun;

    frame ??= requestAnimationFrame(animate);
  };

  let isFitted = false;
  const resizeObserver = new ResizeObserver(() => {
    const { clientHeight, clientWidth } = element;
    if (!clientHeight || !clientWidth) return;

    const aspect = clientWidth / clientHeight;
    if (!isFitted) fitCamera(aspect);
    isFitted = true;

    camera.aspect = aspect;
    camera.updateProjectionMatrix();

    renderer.setPixelRatio(devicePixelRatio);
    renderer.setSize(clientWidth, clientHeight);

    render();
  });
  resizeObserver.observe(element);

  element.append(renderer.domElement);

  const remove = () => {
    if (frame) cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    controls.dispose();
    for (const label of labels.keys()) removeLabel(label);
    renderer.domElement.remove();
    renderer.dispose();

    plan.traverse((object) => {
      if (!(object instanceof three.Mesh)) return;

      object.geometry.dispose();
      object.material.dispose();
    });
  };

  return { remove, update };
};
