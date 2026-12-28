import { RefObject } from 'preact';
import { useEffect, useState } from 'preact/hooks';

/** What only Safari has. On iPhones, only a video can fill the screen. */
type SafariVideo = HTMLVideoElement & {
  webkitEnterFullscreen?: () => void;
  webkitPresentationMode?: 'fullscreen' | 'inline' | 'picture-in-picture';
  webkitSupportsPresentationMode?: (mode: 'picture-in-picture') => boolean;
};

const events = [
  'enterpictureinpicture',
  'fullscreenchange',
  'leavepictureinpicture',
  'webkitpresentationmodechanged',
];

/**
 * Whether a video can be in a window of its own, to be used once it has a
 * picture. In apps on the home screen, iOS wrongly claims that it's possible:
 * only the function of Safari tells the truth there (WebKit bug 303885).
 */
export const useIsPictureInPictureSupported = (
  ref: RefObject<HTMLVideoElement | null>,
): boolean => {
  const [isSupported, setSupported] = useState(false);

  useEffect(() => {
    const video = ref.current as SafariVideo | null;

    setSupported(
      video?.webkitSupportsPresentationMode?.('picture-in-picture') ??
        document.pictureInPictureEnabled,
    );
  }, [ref]);

  return isSupported;
};

export const enterFullscreen = (video: SafariVideo): void => {
  if ('requestFullscreen' in video) {
    video.requestFullscreen().catch(() => {
      // noop
    });
  } else {
    (video as SafariVideo).webkitEnterFullscreen?.();
  }
};

export const enterPictureInPicture = (video: HTMLVideoElement): void => {
  video.requestPictureInPicture().catch(() => {
    // noop
  });
};

/**
 * Whether a video fills the screen or is in a window of its own (picture in
 * picture). Then it's seen, whatever becomes of its place on the page.
 */
export const useIsDetached = (
  ref: RefObject<HTMLVideoElement | null>,
): boolean => {
  const [isDetached, setDetached] = useState(false);

  useEffect(() => {
    const video = ref.current as SafariVideo | null;
    if (!video) return undefined;

    const abort = new AbortController();

    const update = () => {
      const { webkitPresentationMode: mode = 'inline' } = video;
      const isDetached_ =
        mode !== 'inline' ||
        document.fullscreenElement === video ||
        document.pictureInPictureElement === video;

      setDetached(isDetached_);

      // it may have been paused there, where it has other controls
      if (!isDetached_) {
        video.play().catch(() => {
          // noop
        });
      }
    };

    for (const event of events) {
      video.addEventListener(event, update, { signal: abort.signal });
    }

    return () => abort.abort();
  }, [ref]);

  return isDetached;
};
