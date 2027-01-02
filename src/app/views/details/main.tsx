import { Level } from '@iot/iot-monolith/tree';
import { List, Stack } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { AnyObject } from '../../api.js';
import { PageObjectContext } from '../../hooks/use-object-name.js';
import {
  isTrackedCameras,
  isTrackedHome,
  isTrackedPerson,
  TBuzzer,
  TRGBLight,
} from '../../objects.js';
import { Actuator } from './actuator.js';
import { Appliance } from './appliance.js';
import { Automation } from './automation.js';
import { BinarySensor } from './binary-sensor.js';
import { TDevice } from './connection.js';
import { Device } from './device.js';
import { Media } from './media.js';
import { MoreValues } from './more-values.js';
import { NumericSensor } from './numeric-sensor.js';
import { Occupancy } from './occupancy.js';
import { OffTimer } from './off-timer.js';
import { OpenSensor } from './open-sensor.js';
import { OriginSection } from './origin.js';
import { RFReadout } from './rf-readout.js';
import { Sun } from './sun.js';
import { Dishwasher, TrackedDoor } from './tracked.js';
import { TrackedCameras, TrackedHome, TrackedPerson } from './tracker.js';
import { Trigger } from './trigger.js';

const DetailsByKind: FunctionComponent<{
  object: AnyObject;
  // eslint-disable-next-line complexity
}> = ({ object }) => {
  if ('level' in object && object.level === Level.DEVICE) {
    return <Device device={object as TDevice} />;
  }

  if (isTrackedCameras(object)) return <TrackedCameras cameras={object} />;
  if (isTrackedHome(object)) return <TrackedHome home={object} />;
  if (isTrackedPerson(object)) return <TrackedPerson person={object} />;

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
    case 'inputGrouping':
    case 'motion':
    case 'hmmdMotion': {
      return <BinarySensor sensor={object} />;
    }

    case 'led':
    case 'ledGrouping':
    case 'output':
    case 'outputGrouping':
    case 'scene': {
      return <Actuator actuator={object} />;
    }

    case 'brightness':
    case 'humidity':
    case 'pressure':
    case 'temperature':
    case 'tvoc': {
      return <NumericSensor sensor={object} />;
    }

    case 'automatedInputLogic': {
      return <Automation automation={object} />;
    }

    case 'avr':
    case 'infoscreen':
    case 'projector': {
      return <Media device={object} />;
    }

    case 'sunElevation': {
      return <Sun sun={object} />;
    }

    case 'triggerElement': {
      return <Trigger trigger={object} />;
    }

    case 'dryer':
    case 'washer': {
      return <Appliance appliance={object} />;
    }

    case 'dishwasher': {
      return <Dishwasher dishwasher={object} />;
    }

    case 'trackedDoor': {
      return <TrackedDoor door={object} />;
    }

    case 'trackedRoom':
    case 'trackedSubarea': {
      return <Occupancy tracking={object} />;
    }

    case 'rfReadout': {
      return <RFReadout readout={object} />;
    }

    // not in `AnyObject`, as only the test room has them
    case 'buzzer' as typeof object.$:
    case 'ledRGB' as typeof object.$: {
      return <Actuator actuator={object as unknown as TBuzzer | TRGBLight} />;
    }

    default: {
      return null;
    }
  }
};

/** The page of an object, or what is shown of it in a `Layer`. */
export const Details: FunctionComponent<{ object: AnyObject }> = ({
  object,
}) => (
  <PageObjectContext.Provider value={object}>
    <Stack spacing="xLarge">
      <DetailsByKind object={object} />
      <List.Root>
        {/* devices have technical details of their own */}
        {'level' in object && object.level === Level.DEVICE ? null : (
          <MoreValues object={object} />
        )}
        <OriginSection object={object} />
      </List.Root>
    </Stack>
  </PageObjectContext.Provider>
);
