import './screensaver.css';

import { sfClock } from '@bradleyhodges/sfsymbols/sfClock';
import { ControlCards, Settings } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import {
  nextMinuteIncrement,
  useTimeIncrement,
} from '../hooks/use-time-label.js';
import type { RoomName } from '../state/navigation.js';
import {
  isScreensaverActive$,
  setScreensaverActive,
} from '../state/screensaver.js';
import { locale$ } from '../state/translation.js';
import { cameraStreams, getStreamSources } from '../streams.js';
import { flags$ } from '../util/flags.js';
import { screenSize$ } from '../util/screen-size.js';
import { AnyStream } from './any-stream.js';
import { PassiveMap } from './pages/map.js';
import { PassiveStreams } from './stream.js';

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

/**
 * How many streams fit next to each other, so that they are as large as they can
 * be on this screen. Most of them are 16:9.
 */
const getColumns = (count: number, width: number, height: number) => {
  const getSize = (columns: number) =>
    Math.min(width / columns, (height / Math.ceil(count / columns)) * (16 / 9));

  let best = 1;
  for (let columns = 2; columns <= count; columns += 1) {
    if (getSize(columns) > getSize(best)) best = columns;
  }

  return best;
};

/** Streams filling the screen, those of the last row are in its middle. */
const StreamGrid: FunctionComponent<{ ids: readonly string[] }> = ({ ids }) => {
  const { height, width } = screenSize$.value;

  const sources = getStreamSources(ids);
  const columns = getColumns(sources.length, width, height);
  const rows = Math.ceil(sources.length / columns);

  return (
    <PassiveStreams.Provider value>
      <div className="screensaver-streams">
        <div
          className="screensaver-grid"
          style={`--columns: ${columns}; --rows: ${rows}`}
        >
          {sources.map((source) => (
            <div
              key={source.id}
              className="screensaver-stream"
            >
              <AnyStream source={source} />
            </div>
          ))}
        </div>
      </div>
    </PassiveStreams.Provider>
  );
};

/** What has been chosen in the settings. */
const Content: FunctionComponent = () => {
  const { value: isRotating } = flags$.screensaverRotateMap;

  switch (flags$.screensaverContent.value) {
    case 'grid': {
      return <StreamGrid ids={flags$.screensaverGrid.value ?? cameraStreams} />;
    }
    case 'room': {
      return (
        <PassiveMap
          isRotating={isRotating}
          room={flags$.screensaverRoom.value as RoomName}
        />
      );
    }
    case 'stream': {
      return <StreamGrid ids={[flags$.screensaverStream.value]} />;
    }
    default: {
      return <PassiveMap isRotating={isRotating} />;
    }
  }
};

/** The chosen content and the time. Any press ends it. */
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
          <Content />
          <TimeCard />
        </>
      ) : null}
    </Settings.Provider>
  );
};
