import { ValueType } from '@iot/iot-monolith/tree';
import {
  InteractionReference,
  InteractionType,
} from '@iot/iot-monolith/tree-serialization';
import { isPlainObject } from '@mrpelz/misc-utils/oop';
import { List } from '@mrpelz/uikit-ish';
import { ComponentChildren, FunctionComponent } from 'preact';
import { useMemo } from 'preact/hooks';

import { useTypedEmitter } from '../../hooks/use-api.js';
import { getValueLabel } from '../../hooks/use-sensor.js';
import {
  isTrackedCameras,
  isTrackedHome,
  isTrackedPerson,
} from '../../objects.js';
import { t } from '../../state/translation.js';
import { DetailItem } from '../items.js';
import { TimeLabel } from '../time-label.js';
import { getDetailsKind } from './kind.js';

type Value = {
  state: InteractionReference<string, InteractionType.EMIT>;
  unit?: string;
  valueType: ValueType;
};

const isValue = (input: object): input is Value =>
  'state' in input && 'valueType' in input;

const ACTUATOR = [
  'actuatorStaleness.lastChange',
  'actuatorStaleness.lastSeen',
  'actuatorStaleness.stale',
  'brightness',
  'customRampTime',
  'lastChange',
  'lastSeen',
  'main',
];
const APPLIANCE = [
  'estimate',
  'isBottomFilterNeedsCleaning',
  'isBottomFilterPresent',
  'isDoorLocked',
  'isDoorOpen',
  'isFinished',
  'isSocketConnected',
  'maxLoad',
  'remainingMinutes',
  'selectionReadable',
];
const BINARY_SENSOR = [
  'cumulativeHMMDTriggers',
  'distance.main',
  'lastChange',
  'lastSeen',
  'main',
  'triggerAfterCumulativeHMMDTriggers',
];
const MEDIA = ['isSocketConnected', 'masked.main', 'state.main'];
const NUMERIC_SENSOR = [
  'main',
  'metricStaleness',
  'timeSeries.linearRegression.change',
  'timeSeries.main',
  'timeSeries.mean',
  'timeSeries.median',
];
const OPEN_SENSOR = [
  'open.isReceivedValue',
  'open.lastChange',
  'open.main',
  'open.tamperSwitch',
];

/**
 * What the page of each kind of object shows already, by where it is in the
 * object, with everything in there. All the rest is shown by `MoreValues`, so
 * nothing gets lost: neither what's new in the backend nor what's missing here.
 */
const shownValues: Record<string, string[]> = {
  automatedInputLogic: ['automationEnable'],
  avr: MEDIA,
  brightness: NUMERIC_SENSOR,
  buzzer: ACTUATOR,
  cameras: ['camera2', 'camera3', 'camera4', 'hallway'].flatMap((name) =>
    ['connected', 'drift', 'fps', 'lagS', 'privacy', 'privacyUntil'].map(
      (key) => `${name}.${key}`,
    ),
  ),
  dishwasher: ['door', 'running', 'sign'],
  door: OPEN_SENSOR,
  dryer: APPLIANCE,
  hmmdMotion: BINARY_SENSOR,
  home: [
    'anyone',
    'guests',
    'lastArrival',
    'lastDeparture',
    'members',
    'unknown',
  ],
  humidity: NUMERIC_SENSOR,
  infoscreen: MEDIA,
  input: BINARY_SENSOR,
  inputGrouping: BINARY_SENSOR,
  led: ACTUATOR,
  ledGrouping: ACTUATOR,
  ledRGB: ACTUATOR,
  motion: BINARY_SENSOR,
  offTimer: ['active', 'main', 'runoutTime', 'time', 'triggerTime'],
  output: ACTUATOR,
  outputGrouping: ACTUATOR,
  person: [
    'activity',
    'areas',
    'awaySince',
    'cameras',
    'confidence',
    'headingRoom',
    'heightM',
    'home',
    'lastSeen',
    'name',
    'others',
    'room',
    'seen',
    'since',
  ],
  pressure: NUMERIC_SENSOR,
  projector: MEDIA,
  rfReadout: ['lastSeen', 'main'],
  scene: ACTUATOR,
  sunElevation: [
    'azimuth',
    'isAstronomicalTwilight',
    'isCivilTwilight',
    'isDay',
    'isNauticalTwilight',
    'isNight',
    'main',
  ],
  temperature: NUMERIC_SENSOR,
  trackedDoor: ['lastPassedBy', 'occluded', 'raw', 'since', 'state'],
  trackedRoom: [
    'confidence',
    'lastEntry',
    'lastExit',
    'motion',
    'occupied',
    'people',
    'since',
    'unknown',
  ],
  trackedSubarea: ['confidence', 'motion', 'occupied', 'people', 'since'],
  triggerElement: ['lastSeen'],
  // what it's made of is among the measurements
  tvoc: [...NUMERIC_SENSOR, 'eco2.main', 'ethanol.main', 'h2.main'],
  washer: APPLIANCE,
  window: OPEN_SENSOR,
};

const getKind = (object: object) => {
  // excluded from what the kinds are known of, or without a `$`
  if (isTrackedCameras(object)) return 'cameras';
  if (isTrackedHome(object)) return 'home';
  if (isTrackedPerson(object)) return 'person';

  return '$' in object ? String(object.$) : '';
};

// all values in an object, but not in others with a page of their own
const getValues = (
  object: object,
  shown: string[],
  parents: string[] = [],
): [name: string, value: Value][] =>
  Object.entries(object).flatMap(([key, value]) => {
    const path = [...parents, key];

    // what `internal` refers to has its place elsewhere
    if (!isPlainObject(value) || key.startsWith('$') || key === 'internal') {
      return [];
    }
    if (shown.includes(path.join('.')) || getDetailsKind(value)) return [];
    if (isValue(value)) {
      // that is only where the value of its parent is
      const name = key === 'main' && parents.length > 0 ? parents : path;

      return [[name.join('.'), value]];
    }

    return getValues(value, shown, path);
  });

const ValueItem: FunctionComponent<{ name: string; object: Value }> = ({
  name,
  object,
}) => {
  const value: unknown = useTypedEmitter(object).value;

  const label = ((): ComponentChildren => {
    if (value === undefined || value === null) return null;
    if (typeof value === 'boolean') return t(($) => $[value ? 'yes' : 'no']);
    if (typeof value === 'number') {
      return object.unit === 'date' ? (
        <TimeLabel time={value} />
      ) : (
        getValueLabel('', value, object.unit, { minimumFractionDigits: 0 })
      );
    }

    if (Array.isArray(value)) {
      if (value.length === 0) return t(($) => $.none);
      if (value.every((item) => typeof item !== 'object')) {
        return value.join(', ');
      }
    }

    return typeof value === 'string' ? value : JSON.stringify(value);
  })();

  return <DetailItem technicalKey={name}>{label}</DetailItem>;
};

/** Everything else there is to know about an object, closed at first. */
export const MoreValues: FunctionComponent<{ object: object }> = ({
  object,
}) => {
  const values = useMemo(
    () => getValues(object, shownValues[getKind(object)] ?? []),
    [object],
  );

  if (values.length === 0) return null;

  return (
    <List.Section>
      <List.Group>
        <List.CollapsibleRoot>
          <List.Item>
            <List.Content>
              <List.Title render={<List.CollapsibleTrigger />}>
                {t(($) => $.moreValues)}
              </List.Title>
            </List.Content>
            <List.Trailing>
              <List.Disclosure />
            </List.Trailing>
          </List.Item>
          <List.CollapsiblePanel>
            {values.map(([name, value]) => (
              <ValueItem
                key={name}
                name={name}
                object={value}
              />
            ))}
          </List.CollapsiblePanel>
        </List.CollapsibleRoot>
      </List.Group>
    </List.Section>
  );
};
