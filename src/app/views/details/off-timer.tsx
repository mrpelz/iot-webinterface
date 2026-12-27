import { epochs } from '@mrpelz/modifiable-date';
import { List, Progress, Roll, Stack, Typography } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useState } from 'preact/hooks';

import { getId, serialized } from '../../api.js';
import { useTypedCollector, useTypedEmitter } from '../../hooks/use-api.js';
import { useCloseOnLeave } from '../../hooks/use-route.js';
import {
  nextSecond,
  nextSecondIncrement,
  useAbsoluteTimeLabel,
  useDateFromEpoch,
  useDurationLabel,
  useTimeIncrement,
} from '../../hooks/use-time-label.js';
import { api } from '../../main.js';
import { TOffTimer } from '../../objects.js';
import { getTranslationFallback } from '../../state/translation.js';
import { FlipItem, TriggerItem } from '../items.js';
import { Translation } from '../translation.js';

const range = (length: number) => Array.from({ length }, (_, index) => index);

const HOURS = range(25);
const MINUTES = range(60);

const RemainingItem: FunctionComponent<{
  end: number;
  start: number;
}> = ({ end, start }) => {
  const now = useTimeIncrement(nextSecondIncrement)?.getTime() ?? start;
  const remaining = Math.max(0, end - now);

  const remainingLabel = useDurationLabel(remaining, 'digital');
  const endLabel = useAbsoluteTimeLabel(useDateFromEpoch(end));

  return (
    <List.Item>
      <List.Span>
        <Stack
          spacing="small"
          style={{ flex: 1 }}
        >
          <Typography
            style={{ fontVariantNumeric: 'tabular-nums' }}
            textStyle="largeTitle"
          >
            {remainingLabel}
          </Typography>
          <Progress.Root
            aria-label={getTranslationFallback('remainingTime').value}
            max={end - start}
            value={nextSecond(remaining)}
          >
            <Progress.Track>
              <Progress.Indicator className="smooth-progress" />
            </Progress.Track>
          </Progress.Root>
          <Typography
            color="secondary"
            textStyle="subheadline"
          >
            <Translation
              capitalize
              i18nKey="endsAt"
            />{' '}
            {endLabel}
          </Typography>
        </Stack>
      </List.Span>
    </List.Item>
  );
};

// hours and minutes, at least one minute: with no time, a timer never starts
const DurationRoll: FunctionComponent<{
  duration: number;
  onChange: (duration: number) => void;
}> = ({ duration, onChange }) => {
  // shown until the backend confirms (or changes) the duration
  const [pending, setPending] = useState({ from: duration, to: duration });
  const shown = pending.from === duration ? pending.to : duration;

  const hours = Math.floor(shown / epochs.hour);
  const minutes = Math.floor((shown % epochs.hour) / epochs.minute);

  const setDuration = (newHours: number, newMinutes: number) => {
    const to = newHours * epochs.hour + newMinutes * epochs.minute;
    if (to === 0 || to === shown) return;

    setPending({ from: duration, to });
    onChange(to);
  };

  return (
    <Roll.Root>
      <Roll.Column
        editable
        align="end"
        aria-label={getTranslationFallback('hours').value}
        value={hours}
        onValueChange={(value) => setDuration(Number(value), minutes)}
      >
        {HOURS.map((hour) => (
          <Roll.Item
            key={hour}
            disabled={hour === 0 && minutes === 0 && hours > 0}
            value={hour}
          >
            {hour}
          </Roll.Item>
        ))}
      </Roll.Column>
      <Roll.Separator>h</Roll.Separator>
      <Roll.Column
        editable
        align="end"
        aria-label={getTranslationFallback('minutes').value}
        value={minutes}
        onValueChange={(value) => setDuration(hours, Number(value))}
      >
        {MINUTES.map((minute) => (
          <Roll.Item
            key={minute}
            disabled={minute === 0 && hours === 0 && minutes > 0}
            value={minute}
          >
            {minute}
          </Roll.Item>
        ))}
      </Roll.Column>
      <Roll.Separator>min</Roll.Separator>
    </Roll.Root>
  );
};

// the timers of an automation do something else than those of a light
const getDescriptionKey = (timer: object) => {
  const name = api.findPath(getId(timer))?.at(-1) ?? '';

  return ['timerAutomation', 'timerOutput'].includes(name)
    ? `${name}Description`
    : 'offTimerDescription';
};

export const OffTimer: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  actuator: TOffTimer;
}> = ({ actuator }) => {
  useCloseOnLeave();

  const { active, flip, main, runoutTime, time, triggerTime } = actuator;

  const { value: isEnabled } = useTypedEmitter(serialized(main));
  const { value: isActive } = useTypedEmitter(serialized(active.main));
  const { value: isChanged } = useTypedEmitter(serialized(time.isChanged.main));
  const { value: duration = 0 } = useTypedEmitter(serialized(time.main));
  const { value: start } = useTypedEmitter(serialized(triggerTime.main));
  const { value: end } = useTypedEmitter(serialized(runoutTime.main));

  const setDuration = useTypedCollector(serialized(time.main));

  const durationLabel = useDurationLabel(duration);
  const defaultLabel = useDurationLabel(time.initialTime);

  const [isRollOpen, setRollOpen] = useState(false);

  return (
    <List.Root>
      {isEnabled && duration ? (
        <List.Section>
          <List.Group>
            {isActive && start && end ? (
              <RemainingItem
                end={end}
                start={start}
              />
            ) : null}
            <TriggerItem trigger={serialized(active.reset.main)}>
              <Translation
                capitalize
                i18nKey={isActive ? 'restartTimer' : 'startTimer'}
              />
            </TriggerItem>
            {isActive ? (
              <TriggerItem trigger={serialized(active.cancel.main)}>
                <Translation
                  capitalize
                  i18nKey="stopTimer"
                />
              </TriggerItem>
            ) : null}
          </List.Group>
        </List.Section>
      ) : null}
      <List.Section>
        <List.Group>
          <FlipItem
            flip={serialized(flip.main)}
            i18nKey="enabled"
            isOn={isEnabled}
            onFlip={(isOn) => {
              // it needs a duration to ever start
              if (isOn && !duration) setRollOpen(true);
            }}
          />
          <List.CollapsibleRoot
            open={isRollOpen}
            onOpenChange={setRollOpen}
          >
            <List.Item>
              <List.Content>
                <List.Title render={<List.CollapsibleTrigger />}>
                  <Translation
                    capitalize
                    i18nKey="duration"
                  />
                </List.Title>
              </List.Content>
              <List.Trailing>
                <List.Detail>
                  {duration ? durationLabel : <Translation i18nKey="none" />}
                </List.Detail>
                <List.Disclosure />
              </List.Trailing>
            </List.Item>
            <List.CollapsiblePanel>
              <List.Item>
                <List.Span>
                  <DurationRoll
                    duration={duration}
                    onChange={setDuration}
                  />
                </List.Span>
              </List.Item>
            </List.CollapsiblePanel>
          </List.CollapsibleRoot>
          {isChanged && time.initialTime ? (
            <TriggerItem
              detail={defaultLabel}
              trigger={serialized(time.reset.main)}
            >
              <Translation
                capitalize
                i18nKey="resetToDefault"
              />
            </TriggerItem>
          ) : null}
        </List.Group>
        <List.Footer>
          <Translation i18nKey={getDescriptionKey(actuator)} />
        </List.Footer>
      </List.Section>
    </List.Root>
  );
};
