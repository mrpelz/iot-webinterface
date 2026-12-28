import { FunctionComponent } from 'preact';

import { cameras } from '../../cameras.js';
import { CameraStream } from '../camera-streams.js';
import { Streams } from '../stream.js';

/** All cameras at once. */
export const Surveillance: FunctionComponent = () => (
  <Streams>
    {cameras.map((camera) => (
      <CameraStream
        key={camera.name}
        camera={camera}
      />
    ))}
  </Streams>
);
