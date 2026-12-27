import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { List, Stack, Switch } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { AnyObject, getId, serialized } from '../../api.js';
import { useActuator } from '../../hooks/use-actuator.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import { useOffTimer } from '../../hooks/use-off-timer.js';
import { useBinarySensor, useMeasurement } from '../../hooks/use-sensor.js';
import { useDateFromEpoch, useTimeLabel } from '../../hooks/use-time-label.js';
import {
  TActuator,
  TBinarySensor,
  TButton,
  TNumericSensor,
  TOffTimer,
  TOpenSensor,
} from '../../objects.js';
import { pushRoute } from '../../state/stacks.js';
import { getObjectName, isTechnical } from '../../state/title.js';
import { Key } from '../key.js';
import { Translation } from '../translation.js';
import { hasDetails } from './has-details.js';

const ActuatorState: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  actuator: TActuator;
  name: string;
}> = ({ actuator, name }) => {
  const { flip, isOn } = useActuator(actuator);
  const { brightness } = ensureKeys(actuator, 'brightness');
  const { value } = useTypedEmitter(serialized(brightness));

  return (
    <>
      {isOn && value ? (
        <List.Detail>{Math.round(value * 100)} %</List.Detail>
      ) : null}
      <Switch.Root
        aria-label={name}
        checked={isOn}
        onCheckedChange={flip}
      >
        <Switch.Thumb />
      </Switch.Root>
    </>
  );
};

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
const ButtonState: FunctionComponent<{ button: TButton }> = ({ button }) => {
  const { value } = useTypedEmitter(serialized(button.lastSeen.main));

  return (
    <List.Detail>{useTimeLabel(useDateFromEpoch(value)) ?? '—'}</List.Detail>
  );
};

const BinarySensorState: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  sensor: TBinarySensor | TOpenSensor;
}> = ({ sensor }) => {
  const { isOn, states } = useBinarySensor(sensor);

  return <List.Detail>{states[isOn ? 0 : 1]}</List.Detail>;
};

const NumericSensorState: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  sensor: TNumericSensor;
}> = ({ sensor }) => (
  <List.Detail>{useMeasurement(sensor, sensor.$).label}</List.Detail>
);

const OffTimerState: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  timer: TOffTimer;
}> = ({ timer }) => {
  const { isEnabled, running } = useOffTimer(timer);

  return (
    <List.Detail style={{ fontVariantNumeric: 'tabular-nums' }}>
      {running?.label ?? (
        <Translation
          capitalize
          i18nKey={isEnabled ? 'on' : 'off'}
        />
      )}
    </List.Detail>
  );
};

const FunctionState: FunctionComponent<{
  name: string;
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  object: AnyObject;
}> = ({ name, object }) => {
  if (!('$' in object)) return null;

  switch (object.$) {
    case 'led':
    case 'output': {
      return (
        <ActuatorState
          actuator={object}
          name={name}
        />
      );
    }

    case 'button':
    case 'buttonPrimitive': {
      return <ButtonState button={object} />;
    }

    case 'door':
    case 'hmmdMotion':
    case 'input':
    case 'motion':
    case 'window': {
      return <BinarySensorState sensor={object} />;
    }

    case 'brightness':
    case 'humidity':
    case 'pressure':
    case 'temperature':
    case 'tvoc': {
      return <NumericSensorState sensor={object} />;
    }

    case 'offTimer': {
      return <OffTimerState timer={object} />;
    }

    default: {
      return (
        <List.Detail>
          <Key>{object.$}</Key>
        </List.Detail>
      );
    }
  }
};

/**
 * Something a device can do, with its state or a switch. Its key tells which
 * channel it is, its name what a room uses that for.
 */
export const FunctionItem: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  object: AnyObject;
  objectKey: string;
}> = ({ object, objectKey }) => (
  <List.Item>
    <List.Content>
      <List.Title
        render={
          hasDetails(object) ? (
            <button
              type="button"
              onClick={() => pushRoute(getId(object))}
            />
          ) : undefined
        }
      >
        {isTechnical(object) ? <Key>{objectKey}</Key> : getObjectName(object)}
      </List.Title>
      {isTechnical(object) ? null : (
        <List.Subtitle>
          <Key>{objectKey}</Key>
        </List.Subtitle>
      )}
    </List.Content>
    <List.Trailing>
      <Stack
        align="center"
        axis="horizontal"
        spacing="small"
      >
        <FunctionState
          name={getObjectName(object)}
          object={object}
        />
        {hasDetails(object) ? <List.DrillIn /> : null}
      </Stack>
    </List.Trailing>
  </List.Item>
);
