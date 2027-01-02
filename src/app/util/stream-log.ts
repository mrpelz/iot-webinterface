import { computed, effect, signal } from '@preact/signals';

import { pkgVersion, slug } from '../env.js';
import { isPWA } from './useragent.js';

/** All that has been logged since the app was started. */
type Start = { lines: readonly string[]; time: number };

type Details = Record<string, unknown>;

const KEY = 'streamLog';

// how many starts of the app are kept, this one included
const MAX_STARTS = 5;

// The first lines are kept: it's the start that matters. After them, the latest.
const MAX_FIRST_LINES = 200;
const MAX_LINES = 500;

// not to write with each line
const WRITE_TIME = 300;

const readStarts = (): Start[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Start[];
  } catch {
    return [];
  }
};

const earlierStarts = readStarts().slice(1 - MAX_STARTS);
const startTime = Math.round(performance.timeOrigin);
const lines$ = signal<readonly string[]>([]);

/**
 * What has happened to the streams, the last start of the app being the last
 * one. It outlasts the app: what goes wrong as it starts can be read later on.
 */
export const streamLog$ = computed<readonly Start[]>(() => [
  ...earlierStarts,
  { lines: lines$.value, time: startTime },
]);

const write = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(streamLog$.peek()));
  } catch {
    // there's no room for it
  }
};

effect(() => {
  if (lines$.value.length === 0) return undefined;
  const timeout = setTimeout(write, WRITE_TIME);

  return () => clearTimeout(timeout);
});

/** Logs a line, e.g. `1.234 camera3: answer, took=0.456`. */
export const logLine = (
  name: string,
  text: string,
  details: Details = {},
): void => {
  const seconds = ((Date.now() - startTime) / 1000).toFixed(3);
  const line = [
    `${seconds} ${name}: ${text}`,
    ...Object.entries(details).map(([key, value]) => `${key}=${value}`),
  ].join(', ');

  const lines = [...lines$.peek(), line];
  if (lines.length > MAX_LINES) lines.splice(MAX_FIRST_LINES, 1);
  lines$.value = lines;

  // eslint-disable-next-line no-console
  console.debug('stream', line);
};

/** Logs what happens to the stream at a URL. */
export const logStream = (url: string, text: string, details?: Details): void =>
  logLine(new URL(url).pathname.slice(1), text, details);

const logApp = (text: string) =>
  logLine('app', text, {
    online: navigator.onLine,
    visibility: document.visibilityState,
  });

logApp(`${pkgVersion} ${slug}, ${isPWA ? 'PWA' : 'browser'}`);
logApp(navigator.userAgent);

document.addEventListener('visibilitychange', () => logApp('visibilitychange'));
for (const type of ['offline', 'online', 'pagehide', 'pageshow']) {
  addEventListener(type, () => {
    logApp(type);
    // there may be no time left for that later on
    if (type === 'pagehide') write();
  });
}
