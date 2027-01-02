import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import { useOccupancy } from '../../hooks/use-occupancy.js';
import { Person } from '../../hooks/use-people.js';
import {
  useDateFromEpoch,
  useRelativeTimeLabel,
} from '../../hooks/use-time-label.js';
import { TAreaTracking, TRoomTracking } from '../../objects.js';
import { t } from '../../state/translation.js';
import { getPercentage } from '../../util/string.js';
import { DetailItem, TimeItem } from '../items.js';
import { Stop } from '../stop.js';
import { PassingItem, PeopleSection } from './people.js';

/** Of the sensor there, as far as there is one. */
const MotionItem: FunctionComponent<{
  tracking: TAreaTracking | TRoomTracking;
}> = ({ tracking }) => {
  const motion = useTypedEmitter(serialized(tracking.motion)).value as
    { since: number | null; state: 'off' | 'on' } | null | undefined;
  const since = useRelativeTimeLabel(
    useDateFromEpoch(motion?.since ?? undefined),
  );

  return motion ? (
    <DetailItem
      i18nKey="motion"
      subtitle={since}
    >
      {t(($) => $[motion.state === 'on' ? 'yes' : 'no'])}
    </DetailItem>
  ) : null;
};

/** Who came into a room and left it last. */
const PassingSection: FunctionComponent<{
  tracking: TRoomTracking;
}> = ({ tracking }) => {
  const { value: lastEntry } = useTypedEmitter(serialized(tracking.lastEntry));
  const { value: lastExit } = useTypedEmitter(serialized(tracking.lastExit));

  return (
    <List.Root>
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

export const Occupancy: FunctionComponent<{
  tracking: TAreaTracking | TRoomTracking;
}> = ({ tracking }) => {
  const { isOccupied, people } = useOccupancy(tracking);

  const { value: confidence } = useTypedEmitter(
    serialized(tracking.confidence),
  );

  return (
    <>
      <Stop value="summary">
        <List.Root>
          <List.Section>
            <List.Group>
              <DetailItem i18nKey="state">
                {isOccupied === undefined
                  ? undefined
                  : t(($) => $[isOccupied ? 'occupied' : 'empty'])}
              </DetailItem>
              <TimeItem
                i18nKey="since"
                time={serialized(tracking.since)}
              />
              {typeof confidence === 'number' ? (
                <DetailItem i18nKey="confidence">
                  {getPercentage(confidence)}
                </DetailItem>
              ) : null}
              <MotionItem tracking={tracking} />
            </List.Group>
          </List.Section>
          <PeopleSection people={people} />
        </List.Root>
      </Stop>
      {tracking.$ === 'trackedRoom' ? (
        <PassingSection tracking={tracking} />
      ) : null}
    </>
  );
};
