import './floor-plan.css';

import { FunctionComponent } from 'preact';
import { useEffect, useRef } from 'preact/hooks';

import floorPlanSTL from '../../../common/assets/floor-plan/floor-plan.stl';

const loadThree = () =>
  Promise.all([
    import(/* webpackChunkName: "three" */ 'three/webgpu'),
    import(
      /* webpackChunkName: "three-orbitcontrols" */ 'three/addons/controls/OrbitControls.js'
    ),
    import(
      /* webpackChunkName: "three-stlloader" */ 'three/addons/loaders/STLLoader.js'
    ),
  ]);

/** Shows the floor plan in an element, returns what removes it again. */
const showFloorPlan = async (element: HTMLElement) => {
  const [three, { OrbitControls }, { STLLoader }] = await loadThree();

  const geometry = await new STLLoader().loadAsync(floorPlanSTL);
  geometry.rotateX(-(Math.PI / 2));
  geometry.center();

  const material = new three.MeshNormalMaterial();

  const scene = new three.Scene();
  scene.add(new three.Mesh(geometry, material));

  const camera = new three.PerspectiveCamera(35, 1, 0.1, 200);
  camera.position.set(0, 2, 3);

  // transparent: the background is the page's
  const renderer = new three.WebGPURenderer({ alpha: true, antialias: true });
  await renderer.init();

  const controls = new OrbitControls(camera, renderer.domElement);

  // from as far away as needed to see all of it, whatever the screen's shape
  const fitCamera = (aspect: number) => {
    geometry.computeBoundingSphere();
    const { radius = 0 } = geometry.boundingSphere ?? {};

    const height = Math.tan(three.MathUtils.degToRad(camera.fov / 2));
    const angle = Math.atan(height * Math.min(1, aspect));

    camera.position.setLength(radius / Math.sin(angle));
    controls.update();
  };

  // nothing moves by itself, so only render what has changed
  const render = () => renderer.render(scene, camera);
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

  return () => {
    resizeObserver.disconnect();
    controls.dispose();
    renderer.domElement.remove();
    renderer.dispose();
    geometry.dispose();
    material.dispose();
  };
};

export const FloorPlan: FunctionComponent = () => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const { current: element } = ref;
    if (!element) return undefined;

    const removing = showFloorPlan(element);

    return () => {
      removing.then((remove) => remove());
    };
  }, []);

  return (
    <div
      ref={ref}
      className="floor-plan"
    />
  );
};
