import './stream.css';

import { sfArrowUpLeftAndArrowDownRight } from '@bradleyhodges/sfsymbols/sfArrowUpLeftAndArrowDownRight';
import { sfInsetFilledBottomrightRectangle } from '@bradleyhodges/sfsymbols/sfInsetFilledBottomrightRectangle';
import { sfPauseFill } from '@bradleyhodges/sfsymbols/sfPauseFill';
import { ActivityIndicator, Symbol, Typography } from '@mrpelz/uikit-ish';
import { ComponentChildren, FunctionComponent, RefObject } from 'preact';
import { useRef, useState } from 'preact/hooks';

import {
  enterFullscreen,
  enterPictureInPicture,
  useIsDetached,
  useIsPictureInPictureSupported,
} from '../hooks/use-detached-video.js';
import { useInView } from '../hooks/use-in-view.js';
import { useLiveVideo } from '../hooks/use-live-video.js';
import { useIsShown } from '../hooks/use-route.js';
import { useStill } from '../hooks/use-still.js';
import { TextKey } from '../i18n/main.js';
import { isFocused$ } from '../state/focus.js';
import { isScreensaverActive$ } from '../state/screensaver.js';
import { t } from '../state/translation.js';
import { Readable } from './readable.js';

/** Shows a video elsewhere than on the page, once it has a picture. */
const Actions: FunctionComponent<{
  videoRef: RefObject<HTMLVideoElement | null>;
}> = ({ videoRef }) => {
  const isPictureInPictureSupported = useIsPictureInPictureSupported(videoRef);

  return (
    <div className="stream-actions">
      <button
        aria-label={t(($) => $.fullscreen)}
        className="stream-action"
        type="button"
        onClick={() => {
          if (videoRef.current) enterFullscreen(videoRef.current);
        }}
      >
        <Symbol icon={sfArrowUpLeftAndArrowDownRight} />
      </button>
      {isPictureInPictureSupported ? (
        <button
          aria-label={t(($) => $.pictureInPicture)}
          className="stream-action"
          type="button"
          onClick={() => {
            if (videoRef.current) enterPictureInPicture(videoRef.current);
          }}
        >
          <Symbol icon={sfInsetFilledBottomrightRectangle} />
        </button>
      ) : null}
    </div>
  );
};

/**
 * What a camera sees right now. It runs as long as it can be seen, a press
 * pauses it. Until there is a picture, a still is shown if there are any.
 * `children` is what there is to tell about the picture, below it.
 */
export const Stream: FunctionComponent<{
  isPortrait?: boolean;
  /** Without it, there is nothing to be seen right now. */
  src?: string;
  still?: string;
  subtitle?: ComponentChildren;
  /** Without it, there is just the picture, nothing is shown above it. */
  title?: ComponentChildren;
}> = ({ children, isPortrait = false, src, still, subtitle, title }) => {
  const [isPaused, setPaused] = useState(false);

  const frameRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const isInView = useInView(frameRef);
  const isSeen = useIsShown() && isInView && !isScreensaverActive$.value;
  const isDetached = useIsDetached(videoRef);
  const isRunning = !isPaused && (isDetached || (isSeen && isFocused$.value));

  const isPlaying = useLiveVideo(videoRef, isRunning ? src : undefined);
  const poster = useStill(still, isSeen && !isPlaying);

  return (
    <figure
      ref={frameRef}
      className="stream"
      data-portrait={isPortrait ? '' : undefined}
    >
      <video
        ref={videoRef}
        muted
        playsInline
        className="stream-video"
        poster={poster}
      />
      {title ? (
        <figcaption className="stream-caption">
          <span className="stream-title">{title}</span>
          {subtitle}
        </figcaption>
      ) : null}
      {children ? <div className="stream-info">{children}</div> : null}
      {src ? (
        <button
          aria-label={t(($) => $[isPaused ? 'play' : 'pause'])}
          className="stream-button"
          type="button"
          onClick={() => setPaused((wasPaused) => !wasPaused)}
        >
          {isPaused ? <Symbol icon={sfPauseFill} /> : null}
          {isRunning && !isPlaying ? (
            <ActivityIndicator
              aria-label={t(($) => $.loading)}
              color="white"
            />
          ) : null}
        </button>
      ) : null}
      {title && isPlaying ? <Actions videoRef={videoRef} /> : null}
    </figure>
  );
};

/** Several streams, as many next to each other as there is room for. */
export const Streams: FunctionComponent<{
  i18nKey?: TextKey;
  isPortrait?: boolean;
}> = ({ children, i18nKey, isPortrait = false }) => (
  <section className="streams">
    {i18nKey ? (
      <Typography
        render={<h2 />}
        textStyle="headline"
      >
        <Readable>{t(($) => $[i18nKey])}</Readable>
      </Typography>
    ) : null}
    <div
      className="streams-grid"
      data-portrait={isPortrait ? '' : undefined}
    >
      {children}
    </div>
  </section>
);
