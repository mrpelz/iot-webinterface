import type { RoomName } from './state/navigation.js';

const NVR_URL = 'https://nvr.i.wurstsalat.cloud';

type CameraName = 'camera2' | 'camera3' | 'camera4' | 'flur';

export type Camera = {
  name: CameraName;
  /** Those it sees. */
  rooms: readonly RoomName[];
};

/** The cameras, in the order they are shown. */
export const cameras: readonly Camera[] = [
  { name: 'flur', rooms: ['hallway'] },
  { name: 'camera3', rooms: ['kitchen'] },
  { name: 'camera4', rooms: ['livingRoom', 'office'] },
  { name: 'camera2', rooms: ['hallway'] },
];

const getStream = (...path: string[]) =>
  [
    NVR_URL,
    ...path.map((segment) => encodeURIComponent(segment)),
    'stream',
    '',
  ].join('/');

export const getCameraStream = (camera: string): string => getStream(camera);

export const getCameraStill = (camera: string): string =>
  [NVR_URL, camera, 'still', 'jpg', ''].join('/');
