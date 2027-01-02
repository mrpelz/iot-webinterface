import { RefObject } from 'preact';
import { useEffect, useState } from 'preact/hooks';

import { logVideo, watchPictures } from '../util/shown-pictures.js';
import { logStream } from '../util/stream-log.js';

const PLAY_TIME = 1000;

// with these, browsers know that there is somebody
const TOUCH_EVENTS = ['click', 'keydown', 'touchend'];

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
 * tells whether the browser doesn't allow it: depending on its settings (e.g.
 * “Auto-Play Video Previews”, or Low Power Mode), an iPhone only plays a video if
 * something was touched just before. It may be anything, so all videos are
 * started at once then.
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

    const play = async (event?: Event) => {
      const { current: video } = ref;
      // in a window of its own, someone may have paused it
      if (!video?.paused || document.pictureInPictureElement === video) return;

      try {
        await video.play();
        onRefused(false);
        logStream(url, `playing${event ? `, by a ${event.type}` : ''}`);
      } catch (error) {
        const { name } = error as Error;
        if (name === 'NotAllowedError') onRefused(true);
        if (name !== last) logStream(url, `play() failed, ${error}`);
        last = name;
      }
    };

    play();
    const interval = setInterval(() => play(), PLAY_TIME);

    const abort = new AbortController();
    for (const type of TOUCH_EVENTS) {
      addEventListener(type, play, { capture: true, signal: abort.signal });
    }

    return () => {
      abort.abort();
      clearInterval(interval);
    };
  }, [isWanted, onRefused, ref, url]);
};
