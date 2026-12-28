import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { TTrigger } from '../../objects.js';
import { t } from '../../state/translation.js';
import { TimeItem, TriggerItem } from '../items.js';

export const Trigger: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  trigger: TTrigger;
}> = ({ trigger }) => (
  <List.Root>
    <List.Section>
      <List.Group>
        <TriggerItem trigger={serialized(trigger.main)}>
          {t(($) => $.trigger)}
        </TriggerItem>
        <TimeItem
          i18nKey="lastTriggered"
          time={serialized(trigger.lastSeen.main)}
        />
      </List.Group>
    </List.Section>
  </List.Root>
);
