import { sfArrowClockwise } from '@bradleyhodges/sfsymbols/sfArrowClockwise';
import { sfStop } from '@bradleyhodges/sfsymbols/sfStop';
import { epochs } from '@mrpelz/modifiable-date';
import { Card, cardSizes, ControlCards } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { useAutomation } from '../../hooks/use-automation.js';
import { useOffTimer } from '../../hooks/use-off-timer.js';
import { nextSecond } from '../../hooks/use-time-label.js';
import { TextKey } from '../../i18n/main.js';
import { TAutomatedInputLogic, TOffTimer } from '../../objects.js';
import { t } from '../../state/translation.js';
import { DetailsButton } from './details-button.js';
import { CardItem } from './item.js';
import { MenuItem } from './menu.js';
import { getCardProps } from './props.js';

/** A bar with the time a timer has left, or if it isn't running just a state. */
const State: FunctionComponent<{
  running?: { duration: number; label: string; remaining: number };
  state: TextKey;
}> = ({ running, state }) => {
  if (!running) return <Card.Value>{t(($) => $[state])}</Card.Value>;

  const { duration, label, remaining } = running;

  return (
    <Card.Progress
      getAriaValueText={() => label}
      max={duration}
      value={nextSecond(Math.min(remaining, duration))}
    >
      <Card.ProgressBar duration={epochs.second}>
        <Card.ProgressLabel>{t(($) => $[state])}</Card.ProgressLabel>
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
  const { cancel, flip, isEnabled, restart, running } = useOffTimer(timer);

  return (
    <CardItem
      defaultSize="2x1"
      object={timer}
      supportedSizes={cardSizes.progressDisplay}
      // there is no room for more above the bar
      titleLines={1}
      menuItems={
        running ? (
          <>
            <MenuItem
              i18nKey="restartTimer"
              icon={sfArrowClockwise}
              onClick={restart}
            />
            <MenuItem
              i18nKey="stopTimer"
              icon={sfStop}
              onClick={cancel}
            />
          </>
        ) : null
      }
    >
      <ControlCards.Progress
        {...getCardProps(timer, 1)}
        active={isEnabled}
        onClick={running ? cancel : flip}
      >
        <State
          running={running}
          state={isEnabled ? 'on' : 'off'}
        />
        {running ? (
          <Card.CornerButton
            aria-label={t(($) => $.restartTimer)}
            corner="top-trailing"
            icon={sfArrowClockwise}
            onClick={restart}
          />
        ) : null}
        <DetailsButton object={timer} />
      </ControlCards.Progress>
    </CardItem>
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
    <CardItem
      defaultSize="2x1"
      object={automation}
      supportedSizes={cardSizes.progressDisplay}
      // there is no room for more above the bar
      titleLines={1}
    >
      <ControlCards.Progress
        {...getCardProps(automation, 1)}
        active={isEnabled}
        onClick={isRunning ? cancel : flip}
      >
        <State
          running={running}
          state={state}
        />
        <DetailsButton object={automation} />
      </ControlCards.Progress>
    </CardItem>
  );
};
