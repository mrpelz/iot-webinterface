import { logStream } from './stream-log.js';

// pictures come at least four times a second, unless the network is slow
const STILL_TIME = 3000;

const CHECK_TIME = 500;

/**
 * Tells whether a video shows moving pictures, by the pictures themselves: what
 * browsers tell about playing isn't always true.
 */
export const watchPictures = (
  video: HTMLVideoElement,
  onChange: (isMoving: boolean) => void,
  signal: AbortSignal,
): void => {
  let isMoving = false;
  let lastTime = 0;

  const setMoving = (wantsMoving: boolean) => {
    if (isMoving === wantsMoving) return;

    isMoving = wantsMoving;
    onChange(isMoving);
  };

  const onPicture = () => {
    if (signal.aborted) return;

    video.requestVideoFrameCallback(onPicture);
    // the first one is also shown if it isn't played at all
    if (video.paused) return;

    lastTime = Date.now();
    setMoving(true);
  };
  video.requestVideoFrameCallback(onPicture);

  const interval = setInterval(() => {
    // nothing is told about pictures then, e.g. in picture in picture
    if (document.hidden) lastTime = Date.now();
    if (Date.now() - lastTime > STILL_TIME) setMoving(false);
  }, CHECK_TIME);
  signal.addEventListener('abort', () => clearInterval(interval), {
    once: true,
  });
};

/** What to know about a video which doesn't show anything. */
export const logVideo = (
  video: HTMLVideoElement,
  url: string,
  text: string,
): void => {
  const track = (video.srcObject as MediaStream | null)?.getTracks()[0];

  logStream(url, text, {
    error: video.error?.message,
    hidden: document.hidden,
    network: video.networkState,
    paused: video.paused,
    pictures: video.getVideoPlaybackQuality().totalVideoFrames,
    ready: video.readyState,
    size: `${video.videoWidth}x${video.videoHeight}`,
    time: video.currentTime,
    track: track && `${track.readyState}${track.muted ? ' muted' : ''}`,
  });
};
