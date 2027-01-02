import { useComputed, useSignal } from '@preact/signals';
import { FunctionComponent } from 'preact';

import {
  Camera,
  getCameraStill,
  getCameraStream,
  getTrackerStream,
} from '../cameras.js';
import { getName } from '../state/translation.js';
import { KnownMetadata } from '../util/stream-metadata.js';
import { CameraOverlay, getPeopleLines } from './camera-overlay.js';
import { Key } from './key.js';
import { Stream } from './stream.js';

const getRooms = ({ rooms }: Camera) =>
  rooms.map((room) => getName(room)).join(', ');

export const CameraStream: FunctionComponent<{ camera: Camera }> = ({
  camera,
}) => (
  <Stream
    src={getCameraStream(camera.name)}
    still={getCameraStill(camera.name)}
    subtitle={<Key>{camera.name}</Key>}
    title={getRooms(camera)}
  />
);

/** What the tracker sees in the picture of a camera. */
export const TrackerStream: FunctionComponent<{ camera: Camera }> = ({
  camera,
}) => {
  const metadata$ = useSignal<KnownMetadata>();
  const subtitles$ = useComputed(() =>
    metadata$.value?.kind === 'camera'
      ? getPeopleLines(metadata$.value)
      : undefined,
  );

  return (
    <Stream
      metadata$={metadata$}
      overlay={<CameraOverlay metadata$={metadata$} />}
      src={getTrackerStream(camera.trackerName)}
      still={getCameraStill(camera.name)}
      subtitle={<Key>{camera.trackerName}</Key>}
      subtitles={subtitles$.value}
      title={getRooms(camera)}
    />
  );
};
