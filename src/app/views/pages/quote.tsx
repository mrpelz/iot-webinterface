import './quote.css';

import { epochs } from '@mrpelz/modifiable-date';
import { Viewport } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import {
  nextDayIncrement,
  useTimeIncrement,
} from '../../hooks/use-time-label.js';
import { cheesyDevQuotes } from '../../quotes.js';
import { Readable } from '../readable.js';

const getDayInYear = (now: Date) => {
  const start = new Date(now.getFullYear(), 0, 0);
  const offset = start.getTimezoneOffset() - now.getTimezoneOffset();

  return Math.floor(
    (now.getTime() - start.getTime() + offset * epochs.minute) / epochs.day,
  );
};

/** The quote of the day, seen when pulling the page down. */
export const Quote: FunctionComponent = () => {
  const now = useTimeIncrement(nextDayIncrement);

  return (
    <Viewport.Overscroll
      anchor={null}
      className="quote"
      safeArea="inline"
    >
      <Readable>{now ? cheesyDevQuotes.at(getDayInYear(now)) : null}</Readable>
    </Viewport.Overscroll>
  );
};
