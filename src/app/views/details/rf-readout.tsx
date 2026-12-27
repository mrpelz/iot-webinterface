import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import { TRFReadout } from '../../objects.js';
import { DetailItem, TimeItem } from '../items.js';
import { Translation } from '../translation.js';

type Readout = Partial<Record<'espNow' | 'rf433', Record<string, unknown>>>;

const sections = [
  ['rf433', 'ev1527Device'],
  ['espNow', 'espNowDevice'],
] as const;

/** What the RF bridge received last, e.g. to find out a button's code. */
export const RFReadout: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  readout: TRFReadout;
}> = ({ readout }) => {
  const { value } = useTypedEmitter(serialized(readout.main));

  return (
    <List.Root>
      <List.Section>
        <List.Group>
          <TimeItem
            i18nKey="lastSeen"
            time={serialized(readout.lastSeen.main)}
          />
        </List.Group>
      </List.Section>
      {sections.map(([key, title]) => {
        const received = (value as Readout | undefined)?.[key];
        if (!received) return null;

        return (
          <List.Section key={key}>
            <List.Header prominence="nested">
              <List.Title>
                <Translation i18nKey={title} />
              </List.Title>
            </List.Header>
            <List.Group>
              {Object.entries(received).map(([name, part]) => (
                <DetailItem
                  key={name}
                  technicalKey={name}
                >
                  {Array.isArray(part) ? part.join(' ') : String(part)}
                </DetailItem>
              ))}
            </List.Group>
          </List.Section>
        );
      })}
    </List.Root>
  );
};
