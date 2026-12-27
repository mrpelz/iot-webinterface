import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { epochs } from '@mrpelz/modifiable-date';
import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import { useAppliance } from '../../hooks/use-appliance.js';
import {
  nextMinuteIncrement,
  useAbsoluteTimeLabel,
  useTimeIncrement,
} from '../../hooks/use-time-label.js';
import { api } from '../../main.js';
import { TAppliance } from '../../objects.js';
import { Cards, CardSection } from '../cards/main.js';
import { DetailItem, TimeItem } from '../items.js';
import { Translation } from '../translation.js';

// as sent by the bus of the appliance, not everything for both of them
type Selection = {
  dryingTimeMinutes?: number;
  dryness?: string;
  options?: string[];
  program?: string;
  spinRpm?: number;
  temperatureCelsius?: number;
};

const SelectionSection: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  appliance: TAppliance;
}> = ({ appliance }) => {
  const { value } = useTypedEmitter(serialized(appliance.selectionReadable));

  // only the washer tells these
  const { estimate, maxLoad } = ensureKeys(appliance, 'estimate', 'maxLoad');
  const load = useTypedEmitter(serialized(maxLoad)).value as
    { kilograms: number } | undefined;
  const consumption = useTypedEmitter(serialized(estimate)).value as
    { waterLiters: number } | undefined;

  if (!value) return null;

  const {
    dryingTimeMinutes,
    dryness,
    options = [],
    program,
    spinRpm,
    temperatureCelsius,
  } = value as Selection;

  return (
    <List.Section>
      <List.Header prominence="nested">
        <List.Title>
          <Translation
            capitalize
            i18nKey="program"
          />
        </List.Title>
      </List.Header>
      <List.Group>
        <DetailItem i18nKey="program">{program}</DetailItem>
        {temperatureCelsius ? (
          <DetailItem i18nKey="temperature">{temperatureCelsius} °C</DetailItem>
        ) : null}
        {spinRpm ? (
          <DetailItem i18nKey="spinSpeed">{spinRpm} rpm</DetailItem>
        ) : null}
        {dryness ? <DetailItem i18nKey="dryness">{dryness}</DetailItem> : null}
        {dryingTimeMinutes ? (
          <DetailItem i18nKey="duration">{dryingTimeMinutes} min</DetailItem>
        ) : null}
        {options.length > 0 ? (
          <DetailItem i18nKey="options">{options.join(', ')}</DetailItem>
        ) : null}
        {load ? (
          <DetailItem i18nKey="maxLoad">{load.kilograms} kg</DetailItem>
        ) : null}
        {consumption ? (
          <DetailItem i18nKey="water">{consumption.waterLiters} l</DetailItem>
        ) : null}
      </List.Group>
    </List.Section>
  );
};

const EndItem: FunctionComponent<{ remainingMinutes: number }> = ({
  remainingMinutes,
}) => {
  const now = useTimeIncrement(nextMinuteIncrement);
  const end = now
    ? new Date(now.getTime() + remainingMinutes * epochs.minute)
    : undefined;

  return (
    <DetailItem
      i18nKey="endsAt"
      subtitle={`${remainingMinutes} min`}
    >
      {useAbsoluteTimeLabel(end)}
    </DetailItem>
  );
};

/** Whether something is as it should be, only shown once it's known. */
const CheckItem: FunctionComponent<{
  i18nKey: string;
  states: readonly [ifTrue: string, ifFalse: string];
  value: boolean | null | undefined;
}> = ({ i18nKey, states, value }) =>
  value === undefined || value === null ? null : (
    <DetailItem i18nKey={i18nKey}>
      <Translation i18nKey={states[value ? 0 : 1]} />
    </DetailItem>
  );

export const Appliance: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  appliance: TAppliance;
}> = ({ appliance }) => {
  const { $, isDoorOpen, isFinished, isSocketConnected } = appliance;

  const { isRunning, remainingMinutes, state } = useAppliance(appliance);

  const { value: isOpen } = useTypedEmitter(serialized(isDoorOpen));
  const { value: isConnected } = useTypedEmitter(
    serialized(isSocketConnected.main),
  );

  const { isDoorLocked } = ensureKeys(appliance, 'isDoorLocked');
  const { isBottomFilterNeedsCleaning, isBottomFilterPresent } = ensureKeys(
    appliance,
    'isBottomFilterNeedsCleaning',
    'isBottomFilterPresent',
  );
  const { value: isLocked } = useTypedEmitter(serialized(isDoorLocked));
  const { value: isDirty } = useTypedEmitter(
    serialized(isBottomFilterNeedsCleaning),
  );
  const { value: isPresent } = useTypedEmitter(
    serialized(isBottomFilterPresent),
  );

  // whether to be told when it's done, a switch of the room
  const { $path = [] } = serialized(appliance);
  const notification = api.getObject([
    ...$path.slice(0, -1),
    `${$}NotificationEnable`,
  ]);

  return (
    <>
      <Cards>
        <CardSection
          objects={notification ? [appliance, notification] : [appliance]}
        />
      </Cards>
      <List.Root>
        <List.Section>
          <List.Group>
            <DetailItem i18nKey="state">
              <Translation i18nKey={state} />
            </DetailItem>
            {isRunning && remainingMinutes ? (
              <EndItem remainingMinutes={remainingMinutes} />
            ) : null}
            <TimeItem
              i18nKey="lastFinished"
              time={serialized(isFinished.lastSeen.main)}
            />
            <CheckItem
              i18nKey="door"
              states={['open', isLocked ? 'locked' : 'closed']}
              value={isOpen}
            />
            <CheckItem
              i18nKey="filter"
              states={['isBottomFilterNeedsCleaning', 'ok']}
              value={isPresent === false ? undefined : isDirty}
            />
            {isPresent === false ? (
              <DetailItem i18nKey="filter">
                <Translation i18nKey="isBottomFilterMissing" />
              </DetailItem>
            ) : null}
          </List.Group>
        </List.Section>
        <SelectionSection appliance={appliance} />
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
      </List.Root>
    </>
  );
};
