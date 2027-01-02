import { Layout, PageControl, Pager } from '@mrpelz/uikit-ish';
import { useComputed, useSignal } from '@preact/signals';
import { FunctionComponent } from 'preact';
import { useState } from 'preact/hooks';

import {
  Camera,
  cameras,
  getCameraStill,
  getCameraStream,
  getTrackerStream,
} from '../cameras.js';
import { getName, t } from '../state/translation.js';
import { KnownMetadata } from '../util/stream-metadata.js';
import { CameraOverlay, getPeopleLines } from './camera-overlay.js';
import { Key } from './key.js';
import { Readable } from './readable.js';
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

/** One camera at a time, swiped to the next one. Only that one is running. */
export const CameraCarousel: FunctionComponent = () => {
  const [page, setPage] = useState(0);

  return (
    <div className="stream-carousel">
      <Pager.Root
        bleed
        aria-label={t(($) => $.cameras)}
        value={page}
        onValueChange={setPage}
      >
        {cameras.map((camera) => (
          <Pager.Page
            key={camera.name}
            aria-label={getRooms(camera)}
            // next to the sidebar, while swiped also below it
            render={<Layout.Inset />}
          >
            <CameraStream camera={camera} />
          </Pager.Page>
        ))}
      </Pager.Root>
      <div className="stream-carousel-dots">
        <Readable>
          <PageControl
            aria-label={t(($) => $.cameras)}
            count={cameras.length}
            value={page}
            variant="plain"
            onValueChange={setPage}
          />
        </Readable>
      </div>
    </div>
  );
};
