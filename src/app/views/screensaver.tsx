import './screensaver.css';

import { sfClock } from '@bradleyhodges/sfsymbols/sfClock';
import { ControlCards, Settings } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import {
  nextMinuteIncrement,
  useTimeIncrement,
} from '../hooks/use-time-label.js';
import {
  isScreensaverActive$,
  setScreensaverActive,
} from '../state/screensaver.js';
import { locale$ } from '../state/translation.js';
import { FloorPlan } from './pages/floor-plan.js';

const TimeCard: FunctionComponent = () => {
  const locale = locale$.value;
  const now = useTimeIncrement(nextMinuteIncrement);

  return (
    <ControlCards.Value
      className="screensaver-time"
      icon={sfClock}
      label={
        now?.toLocaleDateString(locale, {
          day: 'numeric',
          month: 'long',
          weekday: 'long',
        }) ?? ''
      }
      value={now?.toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
      })}
    />
  );
};

/** The map, turning by itself, and the time. Any press ends it. */
export const Screensaver: FunctionComponent = () => {
  const isActive = isScreensaverActive$.value;

  return (
    <Settings.Provider
      colorScheme="dark"
      render={
        <div
          className="screensaver"
          data-active={isActive ? '' : undefined}
          onClick={() => setScreensaverActive(false)}
        />
      }
    >
      {isActive ? (
        <>
          <FloorPlan isRotating />
          <TimeCard />
        </>
      ) : null}
    </Settings.Provider>
  );
};
