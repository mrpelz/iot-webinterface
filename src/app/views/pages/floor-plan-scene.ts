import type { Node } from 'three/webgpu';

import floorPlanSTL from '../../../common/assets/floor-plan/floor-plan_no_ceilings.stl';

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

/** Shows the floor plan in an element. */
export const showFloorPlan = async (
  element: HTMLElement,
): Promise<{ remove: () => void }> => {
  const [three, tsl, { OrbitControls }, { STLLoader }] = await loadThree();

  const geometry = await new STLLoader().loadAsync(floorPlanSTL);
  geometry.computeBoundingSphere();
  const { center, radius } = geometry.boundingSphere ?? new three.Sphere();

  /**
   * WALLS
   */

  // `height`: up to where a wall is shown
  const walls = outerWalls.map((wall) => ({
    ...wall,
    height: tsl.uniform(WALL_HEIGHT),
  }));

  // whether a point of the model is in a part of a wall which isn't shown
  const { x, y, z } = tsl.positionGeometry;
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

  const material = new three.MeshBasicNodeMaterial({ side: three.DoubleSide });
  material.maskNode = isCut.not();
  // colored by its direction, or where it was cut and shows its inside, gray
  material.colorNode = tsl.frontFacing.select(
    tsl.colorSpaceToWorking(
      tsl.vec4(tsl.packNormalToRGB(tsl.normalView), 1),
      three.SRGBColorSpace,
    ),
    tsl.vec4(0.2, 0.2, 0.2, 1),
  );

  /**
   * SCENE
   */

  // everything in here is placed as in the model, whose height is `z`
  const plan = new three.Group();
  plan.add(new three.Mesh(geometry, material));
  plan.position.copy(center).negate();

  const scene = new three.Scene();
  scene.add(new three.Group().add(plan).rotateX(-Math.PI / 2));
  plan.updateWorldMatrix(true, false);

  const camera = new three.PerspectiveCamera(35, 1, 0.1, 200);
  camera.position.set(0, 2, 3);

  // transparent: the background is the page's
  const renderer = new three.WebGPURenderer({ alpha: true, antialias: true });
  await renderer.init();

  const controls = new OrbitControls(camera, renderer.domElement);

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
   * RENDERING, only as something has changed
   */

  const render = () => {
    cutWalls();
    renderer.render(scene, camera);
  };
  controls.addEventListener('change', render);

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
    resizeObserver.disconnect();
    controls.dispose();
    renderer.domElement.remove();
    renderer.dispose();
    geometry.dispose();
    material.dispose();
  };

  return { remove };
};
