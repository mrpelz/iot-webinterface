import { Signal } from '@preact/signals';
import { RefObject } from 'preact';
import { useEffect, useState } from 'preact/hooks';

import { followFrames } from '../util/frame-metadata.js';
import { BlockedError, playHLS, playWebRTC } from '../util/live-video.js';
import { KnownMetadata } from '../util/stream-metadata.js';

// e.g. as a camera is restarted
const RETRY_TIME = 3000;

// how long all streams are left to HLS if only HTTP gets through, e.g. in the
// network of a hotel
const HLS_ONLY_TIME = 5 * 60_000;

let hlsOnlyUntil = 0;

const leaveWebRTC = () => {
  hlsOnlyUntil = Date.now() + HLS_ONLY_TIME;
};

/**
 * Plays a stream in a video element as long as there is a `src`, and again if
 * it fails: by WebRTC with hardly any delay, or else by HLS. Tells whether there
 * is a picture yet, and with a signal for it, what the tracker tells about it.
 */
export const useLiveVideo = (
  ref: RefObject<HTMLVideoElement | null>,
  src?: string,
  metadata$?: Signal<KnownMetadata | undefined>,
): boolean => {
  const [isPlaying, setPlaying] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const { current: video } = ref;
    if (!video || !src) return undefined;

    const abort = new AbortController();
    const { signal } = abort;

    let timeout: ReturnType<typeof setTimeout> | undefined;

    const retry = () => {
      if (signal.aborted) return;

      timeout ??= setTimeout(() => setAttempt((last) => last + 1), RETRY_TIME);
    };

    const onMetadata = metadata$ && followFrames(video, metadata$, signal);

    const start = async () => {
      if (hlsOnlyUntil < Date.now()) {
        // it's ended on its own if there is HLS instead
        const webRTC = new AbortController();
        signal.addEventListener('abort', () => webRTC.abort(), { once: true });

        try {
          await playWebRTC(video, `${src}/whep`, {
            onEnd: retry,
            onMetadata,
            signal: webRTC.signal,
          });
          return;
        } catch (error) {
          if (signal.aborted) return;
          webRTC.abort();

          // eslint-disable-next-line no-console
          console.error('error playing by WebRTC, trying HLS', error);

          if (error instanceof BlockedError) leaveWebRTC();
          video.srcObject = null;
        }
      }

      await playHLS(video, `${src}/stream/`, {
        onEnd: retry,
        onMetadata,
        signal,
      });
    };

    video.addEventListener('playing', () => setPlaying(true), { signal });
    start().catch(retry);

    return () => {
      abort.abort();
      clearTimeout(timeout);
      setPlaying(false);

      video.srcObject = null;
      video.removeAttribute('src');
      video.load();
    };
  }, [attempt, metadata$, ref, src]);

  return isPlaying;
};
