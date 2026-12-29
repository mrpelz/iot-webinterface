import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Group, Mesh, MeshStandardMaterial } from 'three/webgpu';

import mrpelzFigure from '../../../common/assets/people/mrpelz.glb';
import tsiaFigure from '../../../common/assets/people/tsia.glb';
import { Person, personColors } from '../../hooks/use-people.js';
import type { Three, TSL } from './map-light.js';
import type { CreateMaterial } from './map-solid.js';

export const PERSON_HEIGHT = 1.8;

// a bit of light of their own, also to be found in the dark
const GLOW = 1.2;

/** How much of someone is seen who is just believed to be there. */
const OUT_OF_SIGHT = 0.35;

// how much of the way to that is gone with each frame
const FADE = 0.15;

/** Someone in the model, standing at 0 and looking to the front of it. */
export type Figure = {
  /** Goes on until they look as they should, and tells whether it isn't yet. */
  fade: () => boolean;
  figure: Group;
  /** Whether a camera sees them, and what they are: both may change later. */
  setSeen: (isSeen: boolean, kind: Person['kind']) => void;
};

/**
 * How someone looks tells two things, which have nothing to do with each other:
 *
 * - Who it is: those living here have a figure of their own (Microsoft Rocketbox
 *   avatars), all others the same one in the color of their kind.
 * - Whether a camera sees them: if not, the same figure is translucent.
 */
export const loadFigures = async (
  three: Three,
  tsl: TSL,
  loader: GLTFLoader,
): Promise<(key: string, createMaterial: CreateMaterial) => Figure> => {
  const [mrpelz, tsia] = await Promise.all(
    [mrpelzFigure, tsiaFigure].map(async (url) => {
      const { scene } = await loader.loadAsync(url);
      scene.updateMatrixWorld();

      let found: Mesh | undefined;
      scene.traverse((object) => {
        if (object instanceof three.Mesh) found = object;
      });

      return found;
    }),
  );
  const members = new Map([
    ['mrpelz', mrpelz],
    ['tsia', tsia],
  ]);

  return (key, createMaterial) => {
    const member = members.get(key);
    const mesh = member ?? mrpelz;
    if (!mesh) throw new Error('no figure');

    const { map } = mesh.material as MeshStandardMaterial;
    const plainColor = new three.Color();
    const color =
      member && map ? tsl.texture(map).rgb : tsl.uniform(plainColor).rgb;
    const opacity = tsl.uniform(1);

    const material = createMaterial(color.mul(GLOW), { transparent: true });
    material.opacityNode = opacity;
    const body = new three.Mesh(mesh.geometry, material);

    // first only how far away it is, or an arm was seen through the other one
    const depth = new three.Mesh(
      mesh.geometry,
      new three.MeshBasicNodeMaterial({ colorWrite: false, transparent: true }),
    );

    // before all walls of glass, to be seen through them
    depth.renderOrder = 1;
    body.renderOrder = 1.5;

    // as in the file, whose height is `y`
    const upright = new three.Group().add(depth, body);
    upright.applyMatrix4(mesh.matrixWorld);

    const figure = new three.Group();
    figure.add(new three.Group().add(upright).rotateX(Math.PI / 2));

    let goal: number | undefined;

    return {
      fade: () => {
        const rest = (goal ?? 1) - opacity.value;
        if (Math.abs(rest) < 0.01) return false;

        opacity.value += rest * FADE;

        return true;
      },
      figure,
      setSeen: (isSeen, kind) => {
        plainColor.set(personColors[kind]);

        const next = isSeen ? 1 : OUT_OF_SIGHT;
        // at first, there is nothing to fade from
        if (goal === undefined) opacity.value = next;
        goal = next;
      },
    };
  };
};
