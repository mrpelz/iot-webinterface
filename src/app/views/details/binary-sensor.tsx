import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { useTypedCollector, useTypedEmitter } from '../../hooks/use-api.js';
import { useBinarySensor } from '../../hooks/use-sensor.js';
import { TBinarySensor, TGuardedMotion } from '../../objects.js';
import { Cards } from '../cards/main.js';
import { DetailItem, TextItem, TimeItem, TriggerItem } from '../items.js';
import { Translation } from '../translation.js';
import { Members } from './members.js';

/** How often motion has to be told in a row until it counts, 0 for once. */
const Threshold: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  sensor: TGuardedMotion;
}> = ({
  sensor: {
    cumulativeHMMDTriggers: count,
    triggerAfterCumulativeHMMDTriggers: threshold,
  },
}) => {
  const { value } = useTypedEmitter(serialized(threshold.main));
  const { value: countValue } = useTypedEmitter(serialized(count));
  const { value: isChanged } = useTypedEmitter(
    serialized(threshold.isChanged.main),
  );
  const setValue = useTypedCollector(serialized(threshold.main));

  return (
    <List.Section>
      <List.Group>
        <TextItem
          i18nKey="triggerThreshold"
          inputMode="numeric"
          value={value ?? null}
          onChange={(input) => {
            const next = Math.round(Number(input));
            if (input && next >= 0 && next !== value) setValue(next);
          }}
        />
        {value ? (
          <DetailItem i18nKey="triggerCount">{countValue}</DetailItem>
        ) : null}
        {isChanged ? (
          <TriggerItem
            detail={threshold.initialCount}
            trigger={serialized(threshold.reset.main)}
          >
            <Translation
              capitalize
              i18nKey="resetToDefault"
            />
          </TriggerItem>
        ) : null}
      </List.Group>
    </List.Section>
  );
};

const isGuarded = (sensor: object): sensor is TGuardedMotion =>
  'triggerAfterCumulativeHMMDTriggers' in sensor;

export const BinarySensor: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  sensor: TBinarySensor;
}> = ({ sensor }) => {
  const { lastChange, lastSeen } = sensor;
  const { distance } = ensureKeys(sensor, 'distance');
  const { inputs } = ensureKeys(sensor, 'inputs');

  const { isOn, states } = useBinarySensor(sensor);
  const { value: distanceValue } = useTypedEmitter(serialized(distance?.main));

  return (
    <>
      <List.Root>
        <List.Section>
          <List.Group>
            <DetailItem i18nKey="state">{states[isOn ? 0 : 1]}</DetailItem>
            {distance ? (
              <DetailItem i18nKey="distance">{distanceValue}</DetailItem>
            ) : null}
            <TimeItem
              i18nKey="lastChange"
              time={serialized(lastChange.main)}
            />
            <TimeItem
              i18nKey="lastSeen"
              time={serialized(lastSeen.main)}
            />
          </List.Group>
        </List.Section>
        {isGuarded(sensor) ? <Threshold sensor={sensor} /> : null}
      </List.Root>
      {inputs ? (
        <Cards>
          <Members objects={inputs} />
        </Cards>
      ) : null}
    </>
  );
};
