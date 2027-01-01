import { Signal } from '@preact/signals';
import { RefObject } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';

import { followFrames } from '../util/frame-metadata.js';
import { playHLS } from '../util/hls.js';
import { getLiveStream } from '../util/live-stream.js';
import { KnownMetadata } from '../util/stream-metadata.js';
import { useHeld } from './use-held.js';

type Options = {
  /** Without, it isn't started, and ends after some time. */
  isWanted: boolean;
  /** For what the tracker tells about the picture. */
  metadata$?: Signal<KnownMetadata | undefined>;
  src?: string;
};

// HLS can't go on without its video, so short interruptions are ignored
const HOLD_TIME = 3000;

const RETRY_TIME = 3000;

const play = (video: HTMLVideoElement) => {
  video.play().catch(() => {
    // e.g. as it ended meanwhile
  });
};

/**
 * Shows a stream in a video element: by WebRTC with hardly any delay, or by HLS
 * as long as the network doesn't allow that. Tells whether there is a picture.
 */
export const useLiveVideo = (
  ref: RefObject<HTMLVideoElement | null>,
  { isWanted, metadata$, src }: Options,
): boolean => {
  const [isPlaying, setPlaying] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const hasMetadata = Boolean(metadata$);
  const stream = useMemo(
    () => (src ? getLiveStream(src, hasMetadata) : undefined),
    [hasMetadata, src],
  );

  useEffect(() => (isWanted ? stream?.hold() : undefined), [isWanted, stream]);

  const media = stream?.media$.value;
  const isHeld = useHeld(isWanted, HOLD_TIME);
  const hlsSrc =
    isHeld && !media && stream?.isBlocked$.value ? `${src}/stream/` : undefined;

  useEffect(() => {
    const { current: video } = ref;
    if (!video || !stream || !(media || hlsSrc)) return undefined;

    const abort = new AbortController();
    const { signal } = abort;

    video.addEventListener('loadeddata', () => setPlaying(true), { signal });
    const onMetadata = metadata$ && followFrames(video, metadata$, signal);

    if (media) {
      video.srcObject = media;
      play(video);
      if (onMetadata) {
        signal.addEventListener('abort', stream.listen(onMetadata));
      }
    } else if (hlsSrc) {
      const onError = () => {
        setTimeout(() => {
          if (!signal.aborted) setAttempt((last) => last + 1);
        }, RETRY_TIME);
      };

      playHLS(video, hlsSrc, { onError, onMetadata, signal })
        .then(() => play(video))
        .catch(onError);
    }

    return () => {
      abort.abort();
      setPlaying(false);

      video.srcObject = null;
      video.removeAttribute('src');
      video.load();
    };
  }, [attempt, hlsSrc, media, metadata$, ref, stream]);

  return isPlaying;
};
