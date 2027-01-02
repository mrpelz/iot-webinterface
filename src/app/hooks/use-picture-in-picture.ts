import { useEffect, useState } from 'preact/hooks';

/** What only Safari has. */
type SafariVideo = HTMLVideoElement & {
  webkitSupportsPresentationMode?: (mode: 'picture-in-picture') => boolean;
};

/**
 * Whether a video can be in a window of its own, to be used once it has a
 * picture. In apps on the home screen, iOS wrongly claims that it's possible:
 * only the function of Safari tells the truth there (WebKit bug 303885).
 */
export const useIsPictureInPictureSupported = (
  video?: HTMLVideoElement,
): boolean => {
  const [isSupported, setSupported] = useState(false);

  useEffect(() => {
    setSupported(
      (video as SafariVideo | undefined)?.webkitSupportsPresentationMode?.(
        'picture-in-picture',
      ) ?? document.pictureInPictureEnabled,
    );
  }, [video]);

  return isSupported;
};

export const enterPictureInPicture = (video: HTMLVideoElement): void => {
  video.requestPictureInPicture().catch(() => {
    // noop
  });
};

/**
 * Whether a video is in a window of its own. Then it's seen, whatever becomes of
 * its place on the page.
 */
export const useIsPictureInPicture = (video?: HTMLVideoElement): boolean => {
  const [isPictureInPicture, setPictureInPicture] = useState(false);

  useEffect(() => {
    if (!video) return undefined;

    const abort = new AbortController();
    const { signal } = abort;

    video.addEventListener(
      'enterpictureinpicture',
      () => setPictureInPicture(true),
      { signal },
    );
    video.addEventListener(
      'leavepictureinpicture',
      () => {
        setPictureInPicture(false);

        // it may have been paused there, where it has other controls
        video.play().catch(() => {
          // noop
        });
      },
      { signal },
    );

    return () => {
      abort.abort();
      setPictureInPicture(false);
    };
  }, [video]);

  return isPictureInPicture;
};
