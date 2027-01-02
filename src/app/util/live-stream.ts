import { sleep } from '@mrpelz/misc-utils/sleep';
import { Signal, signal } from '@preact/signals';

import { readOnly } from './signal.js';
import { logStream } from './stream-log.js';
import { readMetadata } from './stream-metadata.js';
import { connect, getStats, waitForEnd } from './web-rtc.js';

/** Gets what the tracker tells about a frame, before it's shown. */
export type OnMetadata = (time: number, text: string) => void;

// How long a stream goes on without anyone watching it, e.g. while pages are
// changed: going on is at once, starting takes seconds.
const LINGER_TIME = 15_000;

// How long to wait after each try in a row without a picture. As a phone wakes
// up, it takes a moment until there is a network.
const RETRY_TIMES = [500, 1000, 2000, 5000, 10_000];

const CHECK_TIME = 500;

/**
 * A stream by WebRTC. It doesn't know who shows it and where: it's connected as
 * long as somebody holds it, and connects again on its own. Only who shows it
 * knows whether there is a picture, see `setShown` and `restart`.
 */
class LiveStream {
  private _abort: AbortController | undefined;
  private _attempt: AbortController | undefined;
  private readonly _hasMetadata: boolean;
  private readonly _hasPicture$ = signal(false);
  private _holders = 0;
  private _leftTime = 0;
  private readonly _listeners = new Set<OnMetadata>();
  private readonly _media$: Signal<MediaStream | undefined> = signal();
  private _retries = 0;
  private _timeout: ReturnType<typeof setTimeout> | undefined;
  private readonly _url: string;

  /** Whether pictures arrive, which doesn't mean that a video shows them. */
  readonly hasPicture$ = readOnly(this._hasPicture$);

  /** Another one for each connection. Any number of videos can show it. */
  readonly media$ = readOnly(this._media$);

  constructor(url: string, hasMetadata: boolean) {
    this._url = url;
    this._hasMetadata = hasMetadata;
  }

  /** Waits for the first picture, and tells what has arrived until then. */
  private async _followPictures(
    connection: RTCPeerConnection,
    signal_: AbortSignal,
  ) {
    let last = '';

    while (!signal_.aborted && !this._hasPicture$.peek()) {
      // eslint-disable-next-line no-await-in-loop
      const stats = await getStats(connection);
      if (signal_.aborted) return;

      const text = JSON.stringify(stats);
      if (text !== last) this._log('arrived', stats);
      last = text;

      if (stats.decoded) this._hasPicture$.value = true;
      // eslint-disable-next-line no-await-in-loop
      await sleep(CHECK_TIME);
    }
  }

  private _log(text: string, details?: Record<string, unknown>) {
    logStream(this._url, text, details);
  }

  private _onFrame(time: number, data: ArrayBuffer) {
    if (this._listeners.size === 0) return;

    const text = readMetadata(data);
    if (!text) return;

    for (const listener of this._listeners) listener(time, text);
  }

  private async _run(end: AbortSignal) {
    while (!end.aborted) {
      const attempt = new AbortController();
      const abort = () => attempt.abort(end.reason);
      end.addEventListener('abort', abort);
      this._attempt = attempt;

      try {
        // eslint-disable-next-line no-await-in-loop
        await this._runOnce(attempt.signal);
      } catch (error) {
        this._log(`failed, ${error}`);
      }

      end.removeEventListener('abort', abort);
      // also closes the connection if it failed by itself
      attempt.abort();

      // otherwise, it may have been started again already
      if (end.aborted) return;
      this._setEnded();

      const time = RETRY_TIMES[this._retries] ?? RETRY_TIMES.at(-1) ?? 0;
      this._retries += 1;
      // eslint-disable-next-line no-await-in-loop
      await sleep(time);
    }
  }

  /** Connects, and goes on until that is lost or ended. */
  private async _runOnce(attempt: AbortSignal) {
    this._log('connecting', { retry: this._retries });

    const { connection, media } = await connect(this._url, {
      onFrame: this._hasMetadata
        ? (time, data) => this._onFrame(time, data)
        : undefined,
      signal: attempt,
    });
    if (attempt.aborted) return;

    this._media$.value = media;
    this._followPictures(connection, attempt).catch((error) =>
      this._log(`${error}`),
    );

    await waitForEnd(connection, attempt);
    this._log('connection ended');
  }

  private _setEnded() {
    this._media$.value = undefined;
    this._hasPicture$.value = false;
  }

  private _start() {
    clearTimeout(this._timeout);
    if (this._abort) return;

    this._abort = new AbortController();
    this._retries = 0;
    this._run(this._abort.signal);
  }

  private _stop() {
    if (!this._abort) return;

    this._log('stopped');
    this._abort.abort(new Error('stopped'));
    this._abort = undefined;
    this._setEnded();
  }

  /** Wants it to go on, until what is returned gets called. */
  hold(): () => void {
    // The timeout for that stands still while an app sleeps. What was connected
    // before isn't anymore, even if the browser doesn't know yet.
    if (this._holders === 0 && Date.now() - this._leftTime > LINGER_TIME) {
      this._stop();
    }

    this._holders += 1;
    this._start();

    return () => {
      this._holders -= 1;
      if (this._holders > 0) return;

      this._leftTime = Date.now();
      this._timeout = setTimeout(() => this._stop(), LINGER_TIME);
    };
  }

  listen(listener: OnMetadata): () => void {
    this._listeners.add(listener);

    return () => this._listeners.delete(listener);
  }

  /** Connects anew, as what there is doesn't show a picture. */
  restart(reason: string): void {
    this._attempt?.abort(new Error(reason));
  }

  /** There is a picture: the next time it's lost, it's tried at once again. */
  setShown(): void {
    this._retries = 0;
  }
}

// one for each stream there is, they are small while nobody holds them
const streams = new Map<string, LiveStream>();

export type { LiveStream };

/** The same stream for the same `src`, wherever it's shown. */
export const getLiveStream = (
  src: string,
  hasMetadata: boolean,
): LiveStream => {
  const key = `${src} ${hasMetadata}`;
  const stream = streams.get(key) ?? new LiveStream(`${src}/whep`, hasMetadata);
  streams.set(key, stream);

  return stream;
};
