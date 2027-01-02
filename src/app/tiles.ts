import { TextKey } from './i18n/main.js';
import { getName } from './state/translation.js';
import { getStreamName, StreamSource, streamSources } from './streams.js';

/** What there is to tell about the home. Also what it's called. */
export const infos = [
  'people',
  'windowsAndDoors',
  'appliances',
  'lights',
] as const satisfies readonly TextKey[];

export type InfoName = (typeof infos)[number];

/** What can be chosen to be a part of the screensaver's grid. */
export type Tile = StreamSource | { id: string; info: InfoName; kind: 'info' };

/** All there are, in the order they are offered. */
export const tiles: readonly Tile[] = [
  ...infos.map((info) => ({
    id: `info.${info}`,
    info,
    kind: 'info' as const,
  })),
  ...streamSources,
];

export const getTileName = (tile: Tile): string =>
  tile.kind === 'info' ? getName(tile.info) : getStreamName(tile);

/** Those that have been chosen, in that order. */
export const getTiles = (ids: readonly string[]): Tile[] =>
  ids.flatMap((id) => tiles.find((tile) => tile.id === id) ?? []);
