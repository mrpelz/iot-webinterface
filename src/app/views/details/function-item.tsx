import './function-item.css';

import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { gridIcons, List, Stack, Switch, Symbol } from '@mrpelz/uikit-ish';
import { ComponentProps, FunctionComponent } from 'preact';
import { useState } from 'preact/hooks';

import { AnyObject, getId, serialized } from '../../api.js';
import { useActuator } from '../../hooks/use-actuator.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import { useOffTimer } from '../../hooks/use-off-timer.js';
import { useOnChange } from '../../hooks/use-on-change.js';
import {
  getValueLabel,
  useBinarySensor,
  useMeasurement,
} from '../../hooks/use-sensor.js';
import {
  TActuator,
  TBinarySensor,
  TButton,
  TBuzzer,
  TNumericSensor,
  TOffTimer,
  TOpenSensor,
  TRFReadout,
  TRGBLight,
} from '../../objects.js';
import { pushRoute } from '../../state/stacks.js';
import { getObjectName, isTechnical } from '../../state/title.js';
import { t } from '../../state/translation.js';
import { Key } from '../key.js';
import { Layer } from '../layer.js';
import { TimeLabel } from '../time-label.js';
import { getDetailsKind } from './kind.js';
import { Details } from './main.js';

const ActuatorState: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  actuator: TActuator;
  name: string;
}> = ({ actuator, name }) => {
  const { flip, isOn, isPending, isSet } = useActuator(actuator);
  const { brightness } = ensureKeys(actuator, 'brightness');
  const { value } = useTypedEmitter(serialized(brightness));

  return (
    <>
      {isOn && value ? (
        <List.Detail>{Math.round(value * 100)} %</List.Detail>
      ) : null}
      <Switch.Root
        aria-label={name}
        checked={isSet}
        indeterminate={isPending}
        onCheckedChange={flip}
      >
        <Switch.Thumb />
      </Switch.Root>
    </>
  );
};

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
const ButtonState: FunctionComponent<{
  button: TButton | TRFReadout;
}> = ({ button }) => {
  const { value } = useTypedEmitter(serialized(button.lastSeen.main));

  // lights up as it is pressed
  const [presses, setPresses] = useState(0);
  useOnChange(value, () => setPresses((old) => old + 1));

  return (
    <List.Detail
      key={presses}
      className={presses ? 'button-pressed' : undefined}
    >
      <TimeLabel time={value} />
    </List.Detail>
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

// a frequency, or the share of each color
const OutputState: FunctionComponent<{ output: TBuzzer | TRGBLight }> = ({
  output,
}) => {
  const { value } = useTypedEmitter(serialized(output.main));

  const label = (() => {
    if (typeof value === 'number') return value ? `${value} Hz` : undefined;

    const {
      b = 0,
      g = 0,
      r = 0,
    } = (value ?? {}) as Partial<Record<'b' | 'g' | 'r', number>>;
    if (!r && !g && !b) return undefined;

    return `${[r, g, b].map((share) => Math.round(share * 100)).join('/')} %`;
  })();

  return <List.Detail>{label ?? t(($) => $.off)}</List.Detail>;
};

const OffTimerState: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  timer: TOffTimer;
}> = ({ timer }) => {
  const { isEnabled, running } = useOffTimer(timer);

  return (
    <List.Detail style={{ fontVariantNumeric: 'tabular-nums' }}>
      {running?.label ?? t(($) => $[isEnabled ? 'on' : 'off'])}
    </List.Detail>
  );
};

/**
 * What there is nothing more special for: its value, or when it was seen if it
 * has none, or at least what it is.
 */
const OtherState: FunctionComponent<{
  object: {
    $: string;
    lastSeen?: TButton['lastSeen'];
    main?: TNumericSensor['main'];
  };
}> = ({ object: { $: kind, lastSeen, main } }) => {
  const { value: time } = useTypedEmitter(serialized(lastSeen?.main));
  // what can only be triggered has no state
  const value: unknown = useTypedEmitter(
    main && 'state' in main ? serialized(main) : undefined,
  ).value;

  if (typeof value === 'number') {
    return <List.Detail>{getValueLabel(kind, value, main?.unit)}</List.Detail>;
  }

  if (typeof value === 'boolean') {
    return <List.Detail>{t(($) => $[value ? 'yes' : 'no'])}</List.Detail>;
  }

  if (typeof value === 'string') return <List.Detail>{value}</List.Detail>;

  return (
    <List.Detail>
      {lastSeen ? <TimeLabel time={time} /> : <Key>{kind}</Key>}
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
    case 'buttonPrimitive':
    case 'rfReadout': {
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

    // not in `AnyObject`, as only the test room has them
    case 'buzzer' as typeof object.$:
    case 'ledRGB' as typeof object.$: {
      return <OutputState output={object as unknown as TBuzzer | TRGBLight} />;
    }

    default: {
      return (
        <OtherState
          object={object as ComponentProps<typeof OtherState>['object']}
        />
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
}> = ({ object, objectKey }) => {
  const kind = getDetailsKind(object);
  const name = isTechnical(object) ? (
    <Key>{objectKey}</Key>
  ) : (
    getObjectName(object)
  );

  return (
    <List.Item>
      <List.Content>
        {kind === 'layer' ? (
          <Layer
            title={name}
            trigger={
              <List.Title render={<button type="button" />}>{name}</List.Title>
            }
          >
            <Details object={object} />
          </Layer>
        ) : (
          <List.Title
            render={
              kind ? (
                <button
                  type="button"
                  onClick={() => pushRoute(getId(object))}
                />
              ) : undefined
            }
          >
            {name}
          </List.Title>
        )}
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
          {kind === 'layer' ? (
            <List.Detail>
              <Symbol icon={gridIcons.open} />
            </List.Detail>
          ) : null}
          {kind === 'page' ? <List.DrillIn /> : null}
        </Stack>
      </List.Trailing>
    </List.Item>
  );
};
