import './people.css';

import { sfPersonFill } from '@bradleyhodges/sfsymbols/sfPersonFill';
import { List, Symbol } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import {
  getPersonName,
  getPlaceLabel,
  LocatedPerson,
  Person,
  personColors,
  usePersonFacts,
} from '../../hooks/use-people.js';
import {
  useAbsoluteTimeLabel,
  useDateFromEpoch,
  useRelativeTimeLabel,
} from '../../hooks/use-time-label.js';
import { TextKey } from '../../i18n/main.js';
import { getName, t } from '../../state/translation.js';
import { DetailItem } from '../items.js';

/** In the same color as on the map, and faded as well if out of sight. */
const PersonItem: FunctionComponent<{
  hasRoom: boolean;
  person: LocatedPerson;
}> = ({ hasRoom, person }) => {
  const { areas, kind, seen } = person;

  const facts = usePersonFacts(person);
  const place = hasRoom
    ? getPlaceLabel(person)
    : areas.map((area) => getName(area)).join(' · ');

  return (
    <List.Item>
      <List.Leading>
        <List.Image variant="symbol">
          <Symbol
            className="person-symbol"
            data-out-of-sight={seen ? undefined : ''}
            icon={sfPersonFill}
            style={{ color: personColors[kind] }}
          />
        </List.Image>
      </List.Leading>
      <List.Content>
        <List.Title>{getPersonName(person)}</List.Title>
        {facts ? <List.Subtitle>{facts}</List.Subtitle> : null}
      </List.Content>
      <List.Trailing>
        {place ? <List.Detail>{place}</List.Detail> : null}
      </List.Trailing>
    </List.Item>
  );
};

/** Who is there, and where unless that is told already. */
export const PeopleSection: FunctionComponent<{
  hasRoom?: boolean;
  people: LocatedPerson[];
}> = ({ hasRoom = false, people }) =>
  people.length > 0 ? (
    <List.Section>
      <List.Header prominence="nested">
        <List.Title>{t(($) => $.people)}</List.Title>
      </List.Header>
      <List.Group>
        {people.map((person) => (
          <PersonItem
            key={person.key}
            hasRoom={hasRoom}
            person={person}
          />
        ))}
      </List.Group>
    </List.Section>
  ) : null;

/** Who entered or left last, and when. */
export const PassingItem: FunctionComponent<{
  i18nKey: TextKey;
  who?: Person & { time?: number };
}> = ({ i18nKey, who }) => {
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
