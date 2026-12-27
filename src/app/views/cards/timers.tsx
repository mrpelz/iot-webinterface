import { Card, cardSizes, ControlCards, Grid } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { useAutomation } from '../../hooks/use-automation.js';
import { useOffTimer } from '../../hooks/use-off-timer.js';
import { getCardIcon } from '../../icons.js';
import { TAutomatedInputLogic, TOffTimer } from '../../objects.js';
import { getObjectName } from '../../state/title.js';
import { getLabel } from '../../state/translation.js';
import { PageButton } from './page-button.js';

/** A bar with the time a timer has left, or if it isn't running just a state. */
const State: FunctionComponent<{
  running?: { duration: number; label: string; remaining: number };
  state: string;
}> = ({ running, state }) => {
  if (!running) return <Card.Value>{getLabel(state)}</Card.Value>;

  const { duration, label, remaining } = running;

  return (
    <Card.Progress
      getAriaValueText={() => label}
      max={duration}
      value={Math.min(remaining, duration)}
    >
      <Card.ProgressBar>
        <Card.ProgressLabel>{getLabel(state)}</Card.ProgressLabel>
        <Card.ProgressDetail>{label}</Card.ProgressDetail>
      </Card.ProgressBar>
    </Card.Progress>
  );
};

/** Cancels the timer while it is running, otherwise enables or disables it. */
export const OffTimerCard: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  timer: TOffTimer;
}> = ({ timer }) => {
  const { cancel, flip, isEnabled, running } = useOffTimer(timer);

  return (
    <Grid.Item
      defaultSize="2x1"
      supportedSizes={cardSizes.progressDisplay}
    >
      <ControlCards.Progress
        {...getCardIcon(serialized(timer))}
        active={isEnabled}
        label={getObjectName(timer)}
        onClick={running ? cancel : flip}
      >
        <State
          running={running}
          state={isEnabled ? 'on' : 'off'}
        />
        <PageButton object={timer} />
      </ControlCards.Progress>
    </Grid.Item>
  );
};

/**
 * Keeps the light on by cancelling its timer while that is running, otherwise
 * enables or disables the automation.
 */
export const AutomationCard: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  automation: TAutomatedInputLogic;
}> = ({ automation }) => {
  const { cancel, flip, isEnabled, isRunning, running, state } =
    useAutomation(automation);

  return (
    <Grid.Item
      defaultSize="2x1"
      supportedSizes={cardSizes.progressDisplay}
    >
      <ControlCards.Progress
        {...getCardIcon(serialized(automation))}
        active={isEnabled}
        label={getObjectName(automation)}
        onClick={isRunning ? cancel : flip}
      >
        <State
          running={running}
          state={state}
        />
        <PageButton object={automation} />
      </ControlCards.Progress>
    </Grid.Item>
  );
};
