import './stream.css';

import { sfArrowDownRightAndArrowUpLeft } from '@bradleyhodges/sfsymbols/sfArrowDownRightAndArrowUpLeft';
import { sfArrowUpLeftAndArrowDownRight } from '@bradleyhodges/sfsymbols/sfArrowUpLeftAndArrowDownRight';
import { sfInsetFilledBottomrightRectangle } from '@bradleyhodges/sfsymbols/sfInsetFilledBottomrightRectangle';
import { sfPauseFill } from '@bradleyhodges/sfsymbols/sfPauseFill';
import { ActivityIndicator, Symbol, Typography } from '@mrpelz/uikit-ish';
import { ComponentChildren, FunctionComponent, RefObject } from 'preact';
import { useRef, useState } from 'preact/hooks';

import { useFullscreen } from '../hooks/use-fullscreen.js';
import { useInView } from '../hooks/use-in-view.js';
import { useLiveVideo } from '../hooks/use-live-video.js';
import {
  enterPictureInPicture,
  useIsPictureInPicture,
  useIsPictureInPictureSupported,
} from '../hooks/use-picture-in-picture.js';
import { useIsShown } from '../hooks/use-route.js';
import { useStill } from '../hooks/use-still.js';
import { TextKey } from '../i18n/main.js';
import { isFocused$ } from '../state/focus.js';
import { isScreensaverActive$ } from '../state/screensaver.js';
import { t } from '../state/translation.js';
import { Readable } from './readable.js';

/** Shows a stream elsewhere than on the page, once it has a picture. */
const Actions: FunctionComponent<{
  isFullscreen: boolean;
  onFullscreenClick: () => void;
  videoRef: RefObject<HTMLVideoElement | null>;
}> = ({ isFullscreen, onFullscreenClick, videoRef }) => {
  const isPictureInPictureSupported = useIsPictureInPictureSupported(videoRef);

  return (
    <div className="stream-actions">
      <button
        aria-label={t(($) => $[isFullscreen ? 'fullscreenExit' : 'fullscreen'])}
        className="stream-action"
        type="button"
        onClick={onFullscreenClick}
      >
        <Symbol
          icon={
            isFullscreen
              ? sfArrowDownRightAndArrowUpLeft
              : sfArrowUpLeftAndArrowDownRight
          }
        />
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

/** Above the picture: what it shows at the top, more about it at the bottom. */
const StreamText: FunctionComponent<{
  subtitle?: ComponentChildren;
  title?: ComponentChildren;
}> = ({ children, subtitle, title }) => (
  <>
    {title ? (
      <figcaption className="stream-caption">
        <span className="stream-title">{title}</span>
        {subtitle}
      </figcaption>
    ) : null}
    {children ? <div className="stream-info">{children}</div> : null}
  </>
);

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

  const screenRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [isFullscreen, toggleFullscreen] = useFullscreen(screenRef);
  const isPictureInPicture = useIsPictureInPicture(videoRef);

  const isInView = useInView(screenRef);
  // in fullscreen, it's also above the screensaver
  const isCovered = isScreensaverActive$.value && !isFullscreen;
  const isSeen = useIsShown() && isInView && !isCovered;
  const isRunning =
    !isPaused && (isPictureInPicture || (isSeen && isFocused$.value));

  const isPlaying = useLiveVideo(videoRef, isRunning ? src : undefined);
  const poster = useStill(still, isSeen && !isPlaying);

  return (
    <figure
      className="stream"
      data-portrait={isPortrait ? '' : undefined}
    >
      {/* all of it can be in fullscreen, while the figure keeps its place */}
      <div
        ref={screenRef}
        className="stream-screen"
        data-fullscreen={isFullscreen ? '' : undefined}
        popover="auto"
      >
        <video
          ref={videoRef}
          muted
          playsInline
          className="stream-video"
          poster={poster}
        />
        <StreamText
          subtitle={subtitle}
          title={title}
        >
          {children}
        </StreamText>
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
        {title && (isPlaying || isFullscreen) ? (
          <Actions
            isFullscreen={isFullscreen}
            videoRef={videoRef}
            onFullscreenClick={toggleFullscreen}
          />
        ) : null}
      </div>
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
