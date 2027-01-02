import { FunctionComponent } from 'preact';

import { building$ } from '../state/navigation.js';
import { StreamSource } from '../streams.js';
import { CameraStream, TrackerStream } from './camera-streams.js';
import { PersonStream } from './person-streams.js';

/** A stream that has been chosen, of whatever kind it is. */
export const AnyStream: FunctionComponent<{ source: StreamSource }> = ({
  source,
}) => {
  if (source.kind === 'camera') return <CameraStream camera={source.camera} />;
  if (source.kind === 'tracker') {
    return <TrackerStream camera={source.camera} />;
  }

  // they are only known once the hierarchy is loaded
  const person = building$.value?.floorplanTracker.people[source.person];

  return person ? <PersonStream person={person} /> : null;
};
