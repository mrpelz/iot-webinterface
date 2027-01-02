import { cameraStreams } from '../streams.js';
import { flags$, flagsLoaded, takeOldFlag } from '../util/flags.js';

// There was only a switch for all cameras once. Who had it on, keeps them.
flagsLoaded
  .then(() => takeOldFlag('hallwayStreamEnable'))
  .then((wasOn) => {
    if (wasOn) flags$.globalStreams.value ??= cameraStreams;
  });
