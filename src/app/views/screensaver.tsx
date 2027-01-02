import './screensaver.css';

import { sfClock } from '@bradleyhodges/sfsymbols/sfClock';
import { ControlCards, Settings } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import type { RoomName } from '../state/navigation.js';
import {
  isScreensaverActive$,
  setScreensaverActive,
} from '../state/screensaver.js';
import { cameraStreams } from '../streams.js';
import { getTiles, Tile } from '../tiles.js';
import { flags$ } from '../util/flags.js';
import { screenSize$ } from '../util/screen-size.js';
import { AnyStream } from './any-stream.js';
import { PassiveMap } from './pages/map.js';
import { ClockTile, InfoTile, useClock } from './screensaver-infos.js';
import { PassiveStreams } from './stream.js';

/** In a corner, above what fills the screen. */
const TimeCard: FunctionComponent = () => {
  const { date = '', time } = useClock();

  return (
    <ControlCards.Value
      className="screensaver-time"
      icon={sfClock}
      label={date}
      value={time}
    />
  );
};

/**
 * How many tiles fit next to each other, so that they are as large as they can
 * be on this screen. All of them are 16:9.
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

const AnyTile: FunctionComponent<{ tile: Tile }> = ({ tile }) =>
  tile.kind === 'info' ? (
    <InfoTile info={tile.info} />
  ) : (
    <AnyStream source={tile} />
  );

/** Tiles filling the screen, those of the last row are in its middle. */
const TileGrid: FunctionComponent<{
  /** The clock is always the first one. */
  hasClock?: boolean;
  ids: readonly string[];
  /** For a stream chosen instead of a grid, it takes all of the screen. */
  isEdgeless?: boolean;
}> = ({ hasClock = false, ids, isEdgeless = false }) => {
  const { height, width } = screenSize$.value;

  const tiles = getTiles(ids);
  const count = tiles.length + (hasClock ? 1 : 0);
  const columns = getColumns(count, width, height);
  const rows = Math.ceil(count / columns);

  return (
    <PassiveStreams.Provider value>
      <div
        className="screensaver-tiles"
        data-edgeless={isEdgeless ? '' : undefined}
      >
        <div
          className="screensaver-grid"
          style={`--columns: ${columns}; --rows: ${rows}`}
        >
          {hasClock ? (
            <div className="screensaver-tile">
              <ClockTile />
            </div>
          ) : null}
          {tiles.map((tile) => (
            <div
              key={tile.id}
              className="screensaver-tile"
            >
              <AnyTile tile={tile} />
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
      return (
        <TileGrid
          hasClock={flags$.screensaverClock.value}
          ids={flags$.screensaverGrid.value ?? cameraStreams}
        />
      );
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
      return (
        <TileGrid
          isEdgeless
          ids={[flags$.screensaverStream.value]}
        />
      );
    }
    default: {
      return <PassiveMap isRotating={isRotating} />;
    }
  }
};

/** The chosen content, and the time if wanted. Any press ends it. */
export const Screensaver: FunctionComponent = () => {
  const isActive = isScreensaverActive$.value;

  // a grid has a tile for it
  const hasTimeCard =
    flags$.screensaverClock.value && flags$.screensaverContent.value !== 'grid';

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
          {hasTimeCard ? <TimeCard /> : null}
        </>
      ) : null}
    </Settings.Provider>
  );
};
