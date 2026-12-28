import { RefObject } from 'preact';
import { useEffect, useState } from 'preact/hooks';

// e.g. as a camera is restarted
const RETRY_TIME = 3000;

// Others may play it as well, but without the text track. All browsers on iOS
// are Safari in this regard.
const isHLSNative = (video: HTMLVideoElement) =>
  navigator.vendor.startsWith('Apple') &&
  Boolean(video.canPlayType('application/vnd.apple.mpegurl'));

/**
 * Plays an HLS stream in a video element as long as there is a `src`, and again
 * if it fails. Tells whether there is a picture yet: that can take a while, as
 * some streams are only made once somebody wants to see them.
 */
export const useLiveVideo = (
  ref: RefObject<HTMLVideoElement | null>,
  src?: string,
): boolean => {
  const [isPlaying, setPlaying] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const { current: video } = ref;
    if (!video || !src) return undefined;

    const abort = new AbortController();
    const { signal } = abort;

    let hls: { destroy: () => void } | undefined;
    let timeout: ReturnType<typeof setTimeout> | undefined;

    const retry = () => {
      timeout ??= setTimeout(() => setAttempt((last) => last + 1), RETRY_TIME);
    };

    const play = () => {
      video.play().catch(() => {
        // noop
      });
    };

    const startHLS = async () => {
      const { default: HLS } = await import(
        /* webpackChunkName: "hls" */ 'hls.js'
      );
      if (signal.aborted || !HLS.isSupported()) return;

      const player = new HLS({
        ignorePlaylistParsingErrors: true,
        preferManagedMediaSource: true,
        // any, there's only one
        subtitlePreference: {},
        xhrSetup: (xhr) => {
          xhr.withCredentials = true;
        },
      });
      hls = player;

      // the lines are shown by the app
      player.subtitleDisplay = false;

      player.on(HLS.Events.ERROR, (_, { fatal }) => {
        if (fatal) retry();
      });

      player.loadSource(src);
      player.attachMedia(video);
      play();
    };

    video.addEventListener('playing', () => setPlaying(true), { signal });
    video.addEventListener('error', retry, { signal });

    if (isHLSNative(video)) {
      video.src = src;
      play();
    } else {
      startHLS();
    }

    return () => {
      abort.abort();
      clearTimeout(timeout);
      setPlaying(false);

      hls?.destroy();
      video.removeAttribute('src');
      video.load();
    };
  }, [attempt, ref, src]);

  return isPlaying;
};
