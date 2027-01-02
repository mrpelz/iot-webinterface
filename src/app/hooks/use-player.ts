import { RefObject } from 'preact';
import { useEffect, useState } from 'preact/hooks';

import { logVideo, watchPictures } from '../util/shown-pictures.js';
import { logStream } from '../util/stream-log.js';

const PLAY_TIME = 1000;

/** Whether a video shows moving pictures, `onChange` gets it while it does. */
export const useHasPictures = (
  ref: RefObject<HTMLVideoElement | null>,
  url: string,
  onChange: (video?: HTMLVideoElement) => void,
): boolean => {
  const [hasPictures, setPictures] = useState(false);

  useEffect(() => {
    const { current: video } = ref;
    if (!video) return undefined;

    const abort = new AbortController();
    watchPictures(
      video,
      (isMoving) => {
        logVideo(video, url, isMoving ? 'SHOWN' : 'no pictures anymore');
        setPictures(isMoving);
        onChange(isMoving ? video : undefined);
      },
      abort.signal,
    );

    return () => {
      abort.abort();
      onChange(undefined);
    };
  }, [onChange, ref, url]);

  return hasPictures;
};

/**
 * Keeps a video playing, as browsers also pause it on their own. `onRefused`
 * tells whether the browser doesn't allow it, e.g. an iPhone to save power. That
 * holds until something is played, also if it's another video by then.
 */
export const useKeepsPlaying = (
  ref: RefObject<HTMLVideoElement | null>,
  url: string,
  isWanted: boolean,
  onRefused: (isRefused: boolean) => void,
): void => {
  useEffect(() => {
    if (!isWanted) return undefined;
    let last = '';

    const play = async () => {
      const { current: video } = ref;
      // in a window of its own, someone may have paused it
      if (!video?.paused || document.pictureInPictureElement === video) return;

      try {
        await video.play();
        onRefused(false);
      } catch (error) {
        const { name } = error as Error;
        if (name === 'NotAllowedError') onRefused(true);
        if (name !== last) logStream(url, `play() failed, ${error}`);
        last = name;
      }
    };

    play();
    const interval = setInterval(play, PLAY_TIME);

    return () => clearInterval(interval);
  }, [isWanted, onRefused, ref, url]);
};
