import { sleep } from '@mrpelz/misc-utils/sleep';
import { Signal, signal } from '@preact/signals';

import { readOnly } from './signal.js';
import { readMetadata } from './stream-metadata.js';
import { connect, NoAnswerError, waitForSilence } from './web-rtc.js';

/** Gets what the tracker tells about a frame, before it's shown. */
export type OnMetadata = (time: number, text: string) => void;

// How long a stream goes on without anyone watching it, e.g. while pages are
// changed: going on is at once, starting takes seconds.
const LINGER_TIME = 15_000;

const RETRY_TIME = 3000;

// there is HLS meanwhile
const BLOCKED_RETRY_TIME = 30_000;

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
  private _holders = 0;
  private readonly _isBlocked$ = signal(false);
  private readonly _listeners = new Set<OnMetadata>();
  private readonly _media$: Signal<MediaStream | undefined> = signal();
  private _timeout: ReturnType<typeof setTimeout> | undefined;
  private readonly _url: string;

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
      // eslint-disable-next-line no-await-in-loop
      const pause = await this._runOnce(end);
      // eslint-disable-next-line no-await-in-loop
      await sleep(pause);
    }
  }

  /** Connects until it ends or fails. Returns how long to wait after that. */
  private async _runOnce(end: AbortSignal): Promise<number> {
    const attempt = new AbortController();
    const abort = () => attempt.abort();
    end.addEventListener('abort', abort);

    try {
      const { connection, media } = await connect(this._url, {
        onFrame: this._hasMetadata
          ? (time, data) => this._onFrame(time, data)
          : undefined,
        signal: attempt.signal,
      });
      if (end.aborted) return 0;

      this._setBlocked(false);
      this._media$.value = media;

      await waitForSilence(connection, attempt.signal);

      return 0;
    } catch (error) {
      if (end.aborted) return 0;

      // eslint-disable-next-line no-console
      console.error('error playing by WebRTC', error);

      if (error instanceof NoAnswerError) return RETRY_TIME;

      this._setBlocked(true);
      return BLOCKED_RETRY_TIME;
    } finally {
      end.removeEventListener('abort', abort);
      attempt.abort();
      // otherwise, it may have been started again already
      if (!end.aborted) this._media$.value = undefined;
    }
  }

  private _setBlocked(isBlocked: boolean) {
    wasBlocked = isBlocked;
    this._isBlocked$.value = isBlocked;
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
    this._media$.value = undefined;
  }

  /** Wants it to go on, until what is returned gets called. */
  hold(): () => void {
    this._holders += 1;
    this._start();

    return () => {
      this._holders -= 1;
      if (this._holders > 0) return;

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
