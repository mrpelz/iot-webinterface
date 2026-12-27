import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import { useBinarySensor } from '../../hooks/use-sensor.js';
import { TBinarySensor } from '../../objects.js';
import { Cards } from '../cards/main.js';
import { DetailItem, TimeItem } from '../items.js';
import { Members } from './members.js';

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
      </List.Root>
      {inputs ? (
        <Cards>
          <Members objects={inputs} />
        </Cards>
      ) : null}
    </>
  );
};
