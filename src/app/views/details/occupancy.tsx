import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import {
  getPersonName,
  Person,
  useOccupancy,
} from '../../hooks/use-occupancy.js';
import {
  useAbsoluteTimeLabel,
  useDateFromEpoch,
  useRelativeTimeLabel,
} from '../../hooks/use-time-label.js';
import { TRoomTracking } from '../../objects.js';
import { getLabel } from '../../state/translation.js';
import { DetailItem, TimeItem } from '../items.js';
import { Translation } from '../translation.js';

/** Who entered or left last, and when. */
const PassingItem: FunctionComponent<{ i18nKey: string; who?: Person }> = ({
  i18nKey,
  who,
}) => {
  const date = useDateFromEpoch(who?.time);
  const time = useAbsoluteTimeLabel(date);

  return (
    <DetailItem
      i18nKey={i18nKey}
      subtitle={useRelativeTimeLabel(date)}
    >
      {who ? [getPersonName(who), time ?? []].flat().join(', ') : null}
    </DetailItem>
  );
};

export const Occupancy: FunctionComponent<{ tracking: TRoomTracking }> = ({
  tracking,
}) => {
  const { isOccupied, people } = useOccupancy(tracking);

  const { value: confidence } = useTypedEmitter(
    serialized(tracking.confidence),
  );
  const { value: lastEntry } = useTypedEmitter(serialized(tracking.lastEntry));
  const { value: lastExit } = useTypedEmitter(serialized(tracking.lastExit));

  return (
    <List.Root>
      <List.Section>
        <List.Group>
          <DetailItem i18nKey="state">
            {isOccupied === undefined
              ? undefined
              : getLabel(isOccupied ? 'occupied' : 'empty')}
          </DetailItem>
          <TimeItem
            i18nKey="since"
            time={serialized(tracking.since)}
          />
          {typeof confidence === 'number' ? (
            <DetailItem i18nKey="confidence">
              {Math.round(confidence * 100)} %
            </DetailItem>
          ) : null}
        </List.Group>
      </List.Section>
      {people.length > 0 ? (
        <List.Section>
          <List.Header prominence="nested">
            <List.Title>
              <Translation
                capitalize
                i18nKey="people"
              />
            </List.Title>
          </List.Header>
          <List.Group>
            {people.map((person, index) => (
              <List.Item key={person.key ?? index}>
                <List.Content>
                  <List.Title>{getPersonName(person)}</List.Title>
                </List.Content>
              </List.Item>
            ))}
          </List.Group>
        </List.Section>
      ) : null}
      <List.Section>
        <List.Group>
          <PassingItem
            i18nKey="lastEntry"
            who={(lastEntry ?? undefined) as Person | undefined}
          />
          <PassingItem
            i18nKey="lastExit"
            who={(lastExit ?? undefined) as Person | undefined}
          />
        </List.Group>
      </List.Section>
    </List.Root>
  );
};
