import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import { TBinarySensor } from '../controls/sensor/binary.js';
import { THMMDMotionSensor } from '../controls/sensor/hmmd-motion.js';
import { DetailItem, TimeItem } from '../items.js';
import { Translation } from '../translation.js';

export const BinarySensor: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  sensor: TBinarySensor | THMMDMotionSensor;
}> = ({ sensor }) => {
  const { lastChange, lastSeen, main } = sensor;
  const { distance } = ensureKeys(sensor, 'distance');

  const { value: isOn } = useTypedEmitter(serialized(main));
  const { value: distanceValue } = useTypedEmitter(serialized(distance?.main));

  const state = isOn ? 'yes' : 'no';

  return (
    <List.Root>
      <List.Section>
        <List.Group>
          <DetailItem i18nKey="state">
            <Translation i18nKey={isOn === undefined ? 'unknown' : state} />
          </DetailItem>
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
  );
};
