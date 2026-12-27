import { Level } from '@iot/iot-monolith/tree';
import { FunctionComponent } from 'preact';

import { AnyObject } from '../../api.js';
import { Placeholder } from '../pages/placeholder.js';
import { BinarySensor } from './binary-sensor.js';
import { TDevice } from './connection.js';
import { Device } from './device.js';
import { OffTimer } from './off-timer.js';
import { OpenSensor } from './open-sensor.js';

export const Details: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  object: AnyObject;
}> = ({ object }) => {
  if ('level' in object && object.level === Level.DEVICE) {
    return <Device device={object as TDevice} />;
  }

  if (!('$' in object)) return null;

  switch (object.$) {
    case 'door':
    case 'window': {
      return <OpenSensor sensor={object} />;
    }

    case 'offTimer': {
      return <OffTimer actuator={object} />;
    }

    case 'input':
    case 'motion':
    case 'hmmdMotion': {
      return <BinarySensor sensor={object} />;
    }

    case 'inputGrouping':
    case 'ledGrouping':
    case 'outputGrouping': {
      return <Placeholder />;
    }

    case 'automatedInputLogic': {
      return <OffTimer actuator={object.timerOutput} />;
    }

    default: {
      return 'offTimer' in object ? (
        <OffTimer actuator={object.offTimer} />
      ) : null;
    }
  }
};
