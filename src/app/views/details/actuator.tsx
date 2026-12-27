import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { TActuator } from '../../objects.js';
import { Cards, CardSection } from '../cards/main.js';
import { TimeItem } from '../items.js';
import { Members } from './members.js';

export const Actuator: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  actuator: TActuator;
}> = ({ actuator }) => {
  // not all outputs have a timer or tell times, only groups have members
  const { offTimer } = ensureKeys(actuator, 'offTimer');
  const { actuatorStaleness } = ensureKeys(actuator, 'actuatorStaleness');
  const {
    lastChange = actuatorStaleness?.lastChange,
    lastSeen = actuatorStaleness?.lastSeen,
  } = ensureKeys(actuator, 'lastChange', 'lastSeen');
  const { lights } = ensureKeys(actuator, 'lights');
  const { outputs = lights } = ensureKeys(actuator, 'outputs');

  return (
    <>
      <Cards>
        <CardSection objects={offTimer ? [actuator, offTimer] : [actuator]} />
        {outputs ? <Members objects={outputs} /> : null}
      </Cards>
      {lastChange && lastSeen ? (
        <List.Root>
          <List.Section>
            <List.Group>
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
      ) : null}
    </>
  );
};
