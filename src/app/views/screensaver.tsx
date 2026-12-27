import './screensaver.css';

import { FunctionComponent } from 'preact';
import { useMemo } from 'preact/hooks';

import {
  nextMinuteIncrement,
  useTimeIncrement,
} from '../hooks/use-time-label.js';
import {
  flipScreensaverActive,
  isScreensaverActive$,
} from '../state/screensaver.js';
import { locale$ } from '../state/translation.js';
import { flags$ } from '../util/flags.js';

const nextMinutePlusDelayIncrement = () => nextMinuteIncrement() + 50;

export const Screensaver: FunctionComponent = () => {
  const locale = locale$.value;

  const { value: isScreensaverPositionRandomized } =
    flags$.screensaverRandomizePosition;

  const isScreensaverActive = isScreensaverActive$.value;

  const nextMinute = useTimeIncrement(
    isScreensaverActive ? nextMinutePlusDelayIncrement : undefined,
  );

  const [time, date, x = 0, y = 0] = useMemo(() => {
    if (!nextMinute) return [];

    const now = new Date();

    return [
      `${now.toLocaleTimeString(locale, {
        hour: '2-digit',
        hour12: false,
        minute: '2-digit',
      })}`,
      `${now.toLocaleDateString(locale, {
        day: '2-digit',
        month: '2-digit',
        weekday: 'long',
        year: 'numeric',
      })}`,
      isScreensaverPositionRandomized ? Math.random() : 0.5,
      isScreensaverPositionRandomized ? Math.random() : 0.5,
    ] as const;
  }, [locale, isScreensaverPositionRandomized, nextMinute]);

  return (
    <div
      className="screensaver"
      data-active={isScreensaverActive ? '' : undefined}
      onClick={flipScreensaverActive}
    >
      {isScreensaverActive ? (
        <time
          className="screensaver-time"
          style={`--x: ${x}; --y: ${y}`}
        >
          {time}
          <br />
          {date}
        </time>
      ) : null}
    </div>
  );
};
