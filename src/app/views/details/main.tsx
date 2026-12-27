import { FunctionComponent } from 'preact';

import { AnyObject } from '../../api.js';
import { BinarySensor } from './binary-sensor.js';
import { GroupChildren } from './group-children.js';
import { OffTimer } from './off-timer.js';
import { OpenSensor } from './open-sensor.js';

export const SubPage: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  object: AnyObject;
}> = ({ object }) => {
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
      return <GroupChildren object={object} />;
    }

    case 'automatedInputLogic': {
      return <OffTimer actuator={object.timerOutput} />;
    }

    default: {
      if ('offTimer' in object) {
        return <OffTimer actuator={object.offTimer} />;
      }

      break;
    }
  }

  return null;
};
