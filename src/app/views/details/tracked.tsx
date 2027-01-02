import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import { Person } from '../../hooks/use-people.js';
import { useBinarySensor } from '../../hooks/use-sensor.js';
import { useTrackedDoor } from '../../hooks/use-tracked.js';
import { TextKey } from '../../i18n/main.js';
import { api } from '../../main.js';
import { TDishwasher, TOpenSensor, TTrackedDoor } from '../../objects.js';
import { getStateName, t } from '../../state/translation.js';
import { CheckItem, DetailItem, TimeItem } from '../items.js';
import { Stop } from '../stop.js';
import { PassingItem } from './people.js';

/**
 * How a camera gets to a state: by what it sees right now, as long as nobody is
 * in the way. See “Devices” in the README of the tracker.
 */
const SightItems: FunctionComponent<{
  /** What it sees, in words. */
  raw?: string;
  tracked: Pick<TTrackedDoor, 'occluded' | 'since'>;
}> = ({ raw, tracked }) => {
  const { value: isOccluded } = useTypedEmitter(serialized(tracked.occluded));

  return (
    <>
      <TimeItem
        i18nKey="since"
        time={serialized(tracked.since)}
      />
      <DetailItem i18nKey="inPicture">{raw}</DetailItem>
      <CheckItem
        i18nKey="view"
        states={['viewBlocked', 'viewFree']}
        value={isOccluded}
      />
    </>
  );
};

const Explanation: FunctionComponent = () => (
  <List.Footer>{t(($) => $.seenByCamera)}</List.Footer>
);

const PartSection: FunctionComponent<{
  i18nKey: TextKey;
  part: TDishwasher['door'];
}> = ({ children, i18nKey, part }) => {
  const { value: state } = useTypedEmitter(serialized(part.state));
  const { value: raw } = useTypedEmitter(serialized(part.raw));

  return (
    <List.Section>
      <List.Header prominence="nested">
        <List.Title>{t(($) => $[i18nKey])}</List.Title>
      </List.Header>
      <List.Group>
        <DetailItem i18nKey="state">{state && getStateName(state)}</DetailItem>
        <SightItems
          raw={raw ? getStateName(raw) : undefined}
          tracked={part}
        />
      </List.Group>
      {children}
    </List.Section>
  );
};

export const Dishwasher: FunctionComponent<{ dishwasher: TDishwasher }> = ({
  dishwasher: { door, running, sign },
}) => (
  <List.Root>
    <PartSection
      i18nKey="operation"
      part={running}
    />
    <PartSection
      i18nKey="dishes"
      part={sign}
    />
    <PartSection
      i18nKey="door"
      part={door}
    >
      <Explanation />
    </PartSection>
  </List.Root>
);

/** What the sensor at the same window says, to see how reliable a camera is. */
const Comparison: FunctionComponent<{
  isOpen: boolean | undefined;
  sensor: TOpenSensor;
}> = ({ isOpen, sensor }) => {
  const { lastChange, main } = sensor.open;
  const { isOn, states } = useBinarySensor(sensor);
  const { value } = useTypedEmitter(serialized(main));

  const areKnown = typeof isOpen === 'boolean' && typeof value === 'boolean';

  return (
    <List.Section>
      <List.Header prominence="nested">
        <List.Title>{t(($) => $.sensor)}</List.Title>
      </List.Header>
      <List.Group>
        <DetailItem i18nKey="state">{states[isOn ? 0 : 1]}</DetailItem>
        <TimeItem
          i18nKey="lastChange"
          time={serialized(lastChange.main)}
        />
        <CheckItem
          i18nKey="sameAsCamera"
          states={['yes', 'no']}
          value={areKnown ? isOpen === value : undefined}
        />
      </List.Group>
    </List.Section>
  );
};

const getOpenLabel = (isOpen: boolean | null | undefined) =>
  typeof isOpen === 'boolean'
    ? t(($) => $[isOpen ? 'open' : 'closed'])
    : undefined;

/** A door or window as a camera sees it. */
export const TrackedDoor: FunctionComponent<{ door: TTrackedDoor }> = ({
  door,
}) => {
  const { isOpen } = useTrackedDoor(door);
  const { value: raw } = useTypedEmitter(serialized(door.raw));
  const { value: lastPassedBy } = useTypedEmitter(
    serialized(door.lastPassedBy),
  );

  // the one in the same room, `[…, room, name]`
  const { $path = [] } = serialized(door);
  const sensor = api.getObject([...$path.slice(0, -1), 'window']) as
    TOpenSensor | undefined;

  return (
    <>
      <Stop value="summary">
        <List.Root>
          <List.Section>
            <List.Group>
              <DetailItem i18nKey="state">{getOpenLabel(isOpen)}</DetailItem>
              <SightItems
                raw={getOpenLabel(raw)}
                tracked={door}
              />
            </List.Group>
            <Explanation />
          </List.Section>
          {sensor ? (
            <Comparison
              isOpen={isOpen}
              sensor={sensor}
            />
          ) : null}
        </List.Root>
      </Stop>
      <List.Root>
        <List.Section>
          <List.Group>
            <PassingItem
              i18nKey="lastPassedBy"
              who={(lastPassedBy ?? undefined) as Person | undefined}
            />
          </List.Group>
        </List.Section>
      </List.Root>
    </>
  );
};
