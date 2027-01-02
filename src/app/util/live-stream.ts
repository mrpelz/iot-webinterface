import { sleep } from '@mrpelz/misc-utils/sleep';
import { Signal, signal } from '@preact/signals';

import { readOnly } from './signal.js';
import { readMetadata } from './stream-metadata.js';
import {
  followPictures,
  NoAnswerError,
  openConnection,
  waitForConnection,
} from './web-rtc.js';

/** Gets what the tracker tells about a frame, before it's shown. */
export type OnMetadata = (time: number, text: string) => void;

// How long a stream goes on without anyone watching it, e.g. while pages are
// changed: going on is at once, starting takes seconds.
const LINGER_TIME = 15_000;

const RETRY_TIME = 3000;

// Connecting only takes moments if the network allows it. After that, there is
// HLS meanwhile.
const BLOCKED_TIME = 5000;

// What the last stream has found out about browser and network, for those to
// come. Each of them still tries on its own.
let wasBlocked = false;

/**
 * A stream by WebRTC. It doesn't know who shows it and where: it's connected as
 * long as somebody holds it, and connects again on its own.
 */
class LiveStream {
  private _abort: AbortController | undefined;
  private readonly _hasMetadata: boolean;
  private readonly _hasPicture$ = signal(false);
  private _holders = 0;
  private readonly _isBlocked$ = signal(false);
  private _leftTime = 0;
  private readonly _listeners = new Set<OnMetadata>();
  private readonly _media$: Signal<MediaStream | undefined> = signal();
  private _timeout: ReturnType<typeof setTimeout> | undefined;
  private readonly _url: string;

  /** Whether pictures arrive, which doesn't mean that a video shows them. */
  readonly hasPicture$ = readOnly(this._hasPicture$);

  /** Whether there is something to play, but not by WebRTC. */
  readonly isBlocked$ = readOnly(this._isBlocked$);

  /** To be shown by any number of videos, while it's connected. */
  readonly media$ = readOnly(this._media$);

  constructor(url: string, hasMetadata: boolean) {
    this._url = url;
    this._hasMetadata = hasMetadata;
  }

  private _onFrame(time: number, data: ArrayBuffer) {
    if (this._listeners.size === 0) return;

    const text = readMetadata(data);
    if (!text) return;

    for (const listener of this._listeners) listener(time, text);
  }

  private async _run(end: AbortSignal) {
    this._isBlocked$.value = wasBlocked;

    while (!end.aborted) {
      try {
        // eslint-disable-next-line no-await-in-loop
        await this._runOnce(end);
      } catch (error) {
        if (end.aborted) return;

        // eslint-disable-next-line no-console
        console.error('error playing by WebRTC', error);

        if (!(error instanceof NoAnswerError)) this._setBlocked(true);
        // eslint-disable-next-line no-await-in-loop
        await sleep(RETRY_TIME);
      }
    }
  }

  /** Connects, and goes on until there are no more pictures. */
  private async _runOnce(end: AbortSignal) {
    const attempt = new AbortController();
    const abort = () => attempt.abort();
    end.addEventListener('abort', abort);

    let timeout: ReturnType<typeof setTimeout> | undefined;

    try {
      const { connection, media } = await openConnection(this._url, {
        onFrame: this._hasMetadata
          ? (time, data) => this._onFrame(time, data)
          : undefined,
        signal: attempt.signal,
      });

      timeout = setTimeout(() => {
        if (!end.aborted) this._setBlocked(true);
      }, BLOCKED_TIME);
      await waitForConnection(connection);
      if (end.aborted) return;

      clearTimeout(timeout);
      this._setBlocked(false);
      this._media$.value = media;

      await followPictures(
        connection,
        () => {
          if (!end.aborted) this._hasPicture$.value = true;
        },
        attempt.signal,
      );
    } finally {
      clearTimeout(timeout);
      end.removeEventListener('abort', abort);
      attempt.abort();
      // otherwise, it may have been started again already
      if (!end.aborted) this._setEnded();
    }
  }

  private _setBlocked(isBlocked: boolean) {
    wasBlocked = isBlocked;
    this._isBlocked$.value = isBlocked;
  }

  private _setEnded() {
    this._media$.value = undefined;
    this._hasPicture$.value = false;
  }

  private _start() {
    clearTimeout(this._timeout);
    if (this._abort) return;

    this._abort = new AbortController();
    this._run(this._abort.signal);
  }

  private _stop() {
    this._abort?.abort();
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
}

// one for each stream there is, they are small while nobody holds them
const streams = new Map<string, LiveStream>();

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
