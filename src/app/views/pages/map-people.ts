import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Group, Mesh, MeshStandardMaterial } from 'three/webgpu';

import mrpelzFigure from '../../../common/assets/people/mrpelz.glb';
import tsiaFigure from '../../../common/assets/people/tsia.glb';
import { Person, personColors } from '../../hooks/use-people.js';
import type { Three, TSL } from './map-light.js';
import type { CreateSolid, CreateSolidMaterials } from './map-solid.js';

export const PERSON_HEIGHT = 1.8;

// a bit of light of their own, also to be found in the dark
const GLOW = 1.2;

// how much of someone is seen who is just believed to be there
const OUT_OF_SIGHT = 0.75;

/** Someone in the model, standing at 0 and looking to the front of it. */
export type Figure = {
  figure: Group;
  /** Whether a camera sees them, and who it is: that may only turn out later. */
  setSeen: (isSeen: boolean, kind: Person['kind']) => void;
};

/**
 * Those living here have a figure of their own (Microsoft Rocketbox avatars), all
 * others the same one in a single color.
 */
export const loadFigures = async (
  three: Three,
  tsl: TSL,
  loader: GLTFLoader,
): Promise<
  (
    key: string,
    createSolid: CreateSolid,
    createSolidMaterials: CreateSolidMaterials,
  ) => Figure
> => {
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

  return (key, createSolid, createSolidMaterials) => {
    const member = members.get(key);
    const mesh = member ?? mrpelz;
    if (!mesh) throw new Error('no figure');

    const { map } = mesh.material as MeshStandardMaterial;
    const plainColor = new three.Color();
    const color =
      member && map ? tsl.texture(map).rgb : tsl.uniform(plainColor).rgb;
    const glassiness = tsl.uniform(0);

    const materials = createSolidMaterials(color.mul(GLOW), {
      glassiness,
      order: 1,
    });
    const solid = createSolid(mesh.geometry, materials);
    // as in the file, whose height is `y`
    solid.applyMatrix4(mesh.matrixWorld);

    const figure = new three.Group();
    figure.add(new three.Group().add(solid).rotateX(Math.PI / 2));

    return {
      figure,
      setSeen: (isSeen, kind) => {
        plainColor.set(personColors[kind]);
        glassiness.value = isSeen ? 0 : OUT_OF_SIGHT;
      },
    };
  };
};
