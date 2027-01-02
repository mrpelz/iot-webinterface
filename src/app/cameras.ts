import type { RoomName } from './state/navigation.js';

const NVR_URL = 'https://nvr.i.wurstsalat.cloud';

/** Where the tracker is, for its live plan. */
export const TRACKER_URL = 'https://floorplan-tracker.i.wurstsalat.cloud';

type CameraName = 'camera2' | 'camera3' | 'camera4' | 'flur';

export type Camera = {
  name: CameraName;
  /** Those it sees. */
  rooms: readonly RoomName[];
  /** What the tracker calls it. */
  trackerName: string;
};

/** The cameras, in the order they are shown. */
export const cameras: readonly Camera[] = [
  { name: 'flur', rooms: ['hallway'], trackerName: 'hallway' },
  { name: 'camera3', rooms: ['hallway'], trackerName: 'camera3' },
  { name: 'camera4', rooms: ['livingRoom', 'office'], trackerName: 'camera4' },
  { name: 'camera2', rooms: ['kitchen'], trackerName: 'camera2' },
];

// where MediaMTX has it, see `useLiveVideo` for what is below that
const getStream = (...path: string[]) =>
  [NVR_URL, ...path.map((segment) => encodeURIComponent(segment))].join('/');

export const getCameraStream = (camera: string): string => getStream(camera);

/** What the camera has seen lately, also for what the tracker makes of it. */
export const getCameraStill = (camera: string): string =>
  [NVR_URL, camera, 'still', 'jpg', ''].join('/');

/**
 * The picture of a camera as the tracker has it. What it sees in there comes
 * along as metadata, see `CameraOverlay`.
 */
export const getTrackerStream = (trackerName: string): string =>
  getStream('tracker', 'clean', 'cam', trackerName);

/** Follows someone through all cameras: by name, or by the key of a stranger. */
export const getPersonStream = (person: string): string =>
  getStream('tracker', 'person', person);

/** A plan of the tracker to be embedded, live. */
export const getFloorPlan = (plan: string, theme: string): string =>
  `${TRACKER_URL}/embed.html?${new URLSearchParams({ plan, theme })}`;
