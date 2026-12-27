import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import { TOpenSensor } from '../controls/sensor/open.js';
import { DetailItem, TimeItem } from '../items.js';
import { Translation } from '../translation.js';

export const OpenSensor: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  sensor: TOpenSensor;
}> = ({ sensor }) => {
  const {
    open: { isReceivedValue, lastChange, main: open, tamperSwitch },
  } = sensor;

  const { value: isOpen } = useTypedEmitter(serialized(open));
  const { value: isTampered } = useTypedEmitter(serialized(tamperSwitch.main));
  const { value: isReceived } = useTypedEmitter(
    serialized(isReceivedValue.main),
  );

  const state = isOpen ? 'open' : 'closed';

  return (
    <List.Root>
      <List.Section>
        <List.Group>
          <DetailItem i18nKey="state">
            <Translation i18nKey={isOpen === undefined ? 'unknown' : state} />
          </DetailItem>
          <TimeItem
            i18nKey="lastChange"
            time={serialized(lastChange.main)}
          />
        </List.Group>
      </List.Section>
      <List.Section>
        <List.Group>
          <DetailItem i18nKey="tamperSwitch">
            {isTampered ? <Translation i18nKey="triggered" /> : null}
          </DetailItem>
          <TimeItem
            i18nKey="lastChange"
            time={serialized(tamperSwitch.lastChange.main)}
          />
        </List.Group>
      </List.Section>
      <List.Section>
        <List.Group>
          <DetailItem i18nKey="restored">
            <Translation i18nKey={isReceived ? 'no' : 'yes'} />
          </DetailItem>
        </List.Group>
      </List.Section>
    </List.Root>
  );
};
