import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { getPower, useMedia } from '../../hooks/use-media.js';
import { TMediaDevice } from '../../objects.js';
import { Cards, CardSection } from '../cards/main.js';
import { CheckItem, DetailItem, TimeItem } from '../items.js';
import { ButtonsSection } from './origin.js';

export const Media: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  device: TMediaDevice;
}> = ({ device }) => {
  const { isConnected, isMasked, isOn, states } = useMedia(device);

  const power = getPower(device);
  const { lastChange, lastSeen } = ensureKeys(power, 'lastChange', 'lastSeen');
  const { isSocketConnected } = ensureKeys(device, 'isSocketConnected');

  return (
    <>
      <Cards>
        <CardSection objects={[device]} />
      </Cards>
      <List.Root>
        <List.Section>
          <List.Group>
            <DetailItem i18nKey="state">{states[isOn ? 0 : 1]}</DetailItem>
            <CheckItem
              i18nKey="masked"
              states={['yes', 'no']}
              value={isMasked}
            />
            <TimeItem
              i18nKey="lastChange"
              time={serialized(lastChange?.main)}
            />
            <TimeItem
              i18nKey="lastSeen"
              time={serialized(lastSeen?.main)}
            />
          </List.Group>
        </List.Section>
        {isSocketConnected ? (
          <List.Section>
            <List.Group>
              <CheckItem
                i18nKey="connection"
                states={['online', 'offline']}
                value={isConnected}
              />
              <TimeItem
                i18nKey="lastChange"
                time={serialized(isSocketConnected.lastChange.main)}
              />
            </List.Group>
          </List.Section>
        ) : null}
        <ButtonsSection actuator={power} />
      </List.Root>
    </>
  );
};
