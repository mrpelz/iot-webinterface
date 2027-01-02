import { useEffect } from 'preact/hooks';

import { language$ } from '../state/translation.js';

const showSubtitles = (video: HTMLVideoElement, text: string) => {
  // the last one is used again, as a track can't be removed
  const track =
    video.textTracks[0] ??
    video.addTextTrack('subtitles', '', language$.peek());

  // from the beginning to the end: it's replaced once it isn't true anymore
  const cue = new VTTCue(0, Number.MAX_SAFE_INTEGER, text);
  track.mode = 'showing';
  track.addCue(cue);

  return () => {
    track.removeCue(cue);
    track.mode = 'hidden';
  };
};

/**
 * Shows a text as the subtitle of a video, as long as `isShown`: for where the
 * video is all there is, in picture in picture. Whether the text is shown there
 * is up to the browser.
 */
export const useSubtitles = (
  video: HTMLVideoElement | undefined,
  text: string | undefined,
  isShown: boolean,
): void => {
  useEffect(
    () => (video && isShown && text ? showSubtitles(video, text) : undefined),
    [isShown, text, video],
  );
};
