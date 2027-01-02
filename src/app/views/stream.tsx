import './stream.css';

import { sfArrowDownRightAndArrowUpLeft } from '@bradleyhodges/sfsymbols/sfArrowDownRightAndArrowUpLeft';
import { sfArrowUpLeftAndArrowDownRight } from '@bradleyhodges/sfsymbols/sfArrowUpLeftAndArrowDownRight';
import { sfInsetFilledBottomrightRectangle } from '@bradleyhodges/sfsymbols/sfInsetFilledBottomrightRectangle';
import { ActivityIndicator, Symbol, Typography } from '@mrpelz/uikit-ish';
import { Signal } from '@preact/signals';
import {
  ComponentChildren,
  createContext,
  FunctionComponent,
  RefObject,
} from 'preact';
import { useContext, useEffect, useRef, useState } from 'preact/hooks';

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
import { useSubtitles } from '../hooks/use-subtitles.js';
import { TextKey } from '../i18n/main.js';
import { isScreensaverActive$ } from '../state/screensaver.js';
import { t } from '../state/translation.js';
import { isBrowserVisible$, isVisible$ } from '../state/visibility.js';
import { KnownMetadata } from '../util/stream-metadata.js';
import { Readable } from './readable.js';

/** Streams in there are only looked at, also while nobody touches anything. */
export const PassiveStreams = createContext(false);

/** In fullscreen, there is only the picture at first, as on iOS. */
const useActionsShown = (isFullscreen: boolean) => {
  const [areShown, setShown] = useState(false);

  useEffect(() => setShown(false), [isFullscreen]);

  return [areShown, () => setShown((wereShown) => !wereShown)] as const;
};

const useIsSeen = (ref: RefObject<Element | null>, isPassive: boolean) => {
  const isShown = useIsShown();
  const isInView = useInView(ref);

  const isUsed = isVisible$.value && !isScreensaverActive$.value;
  const isBrowserVisible = isBrowserVisible$.value;

  return isShown && isInView && (isPassive ? isBrowserVisible : isUsed);
};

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

/**
 * What was seen lately, below the video until that has a picture. It isn't the
 * `poster` of the video: that's gone as soon as it starts loading.
 */
const Still: FunctionComponent<{
  isRefreshed: boolean;
  isShown: boolean;
  url: string;
}> = ({ isRefreshed, isShown, url }) => {
  const src = useStill(url, isShown && isRefreshed);

  return src && isShown ? (
    <img
      alt=""
      className="stream-still"
      src={src}
    />
  ) : null;
};

/** Puts something exactly on the picture of a stream, wherever that is. */
const OverPicture: FunctionComponent<{
  aspectRatio: number;
  children: ComponentChildren;
}> = ({ aspectRatio, children }) => (
  <div className="stream-overlay">
    <div
      className="stream-overlay-picture"
      style={`--stream-aspect-ratio: ${aspectRatio}`}
    >
      {children}
    </div>
  </div>
);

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
 * brings it into fullscreen. Until there is a picture, a still is shown if there
 * are any. `children` is what there is to tell about the picture, below it.
 */
export const Stream: FunctionComponent<{
  isPortrait?: boolean;
  /** For what the tracker tells about the picture. */
  metadata$?: Signal<KnownMetadata | undefined>;
  /** What is drawn on the picture, as large as that is. */
  overlay?: ComponentChildren;
  /** Without it, there is nothing to be seen right now. */
  src?: string;
  still?: string;
  subtitle?: ComponentChildren;
  /** The same as a text, for picture in picture. */
  subtitles?: string;
  /** Without it, there is just the picture, nothing is shown above it. */
  title?: ComponentChildren;
}> = ({
  children,
  isPortrait = false,
  metadata$,
  overlay,
  src,
  still,
  subtitle,
  subtitles,
  title,
}) => {
  const [aspectRatio, setAspectRatio] = useState(16 / 9);

  const screenRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [isFullscreen, toggleFullscreen] = useFullscreen(screenRef);
  const [areActionsShown, toggleActions] = useActionsShown(isFullscreen);
  const isPictureInPicture = useIsPictureInPicture(videoRef);

  const isPassive = useContext(PassiveStreams);
  const isSeen = useIsSeen(screenRef, isPassive);
  const isRunning = isPictureInPicture || isSeen;

  const isPlaying = useLiveVideo(videoRef, {
    isWanted: isRunning,
    metadata$,
    src,
  });
  useSubtitles(videoRef, subtitles, isPictureInPicture);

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
        {still ? (
          <Still
            isRefreshed={isSeen}
            isShown={!isPlaying}
            url={still}
          />
        ) : null}
        <video
          ref={videoRef}
          muted
          playsInline
          className="stream-video"
          data-playing={isPlaying ? '' : undefined}
          onResize={({ currentTarget: { videoHeight, videoWidth } }) => {
            if (videoHeight > 0) setAspectRatio(videoWidth / videoHeight);
          }}
        />
        {overlay ? (
          <OverPicture aspectRatio={aspectRatio}>{overlay}</OverPicture>
        ) : null}
        <StreamText
          subtitle={subtitle}
          title={title}
        >
          {children}
        </StreamText>
        {src && isRunning && !isPlaying ? (
          <div className="stream-loading">
            <ActivityIndicator
              aria-label={t(($) => $.loading)}
              color="white"
            />
          </div>
        ) : null}
        {src && !isPassive ? (
          <button
            aria-expanded={isFullscreen ? areActionsShown : undefined}
            aria-label={t(($) => $[isFullscreen ? 'controls' : 'fullscreen'])}
            className="stream-button"
            type="button"
            onClick={isFullscreen ? toggleActions : toggleFullscreen}
          />
        ) : null}
        {!isPassive && title && (isFullscreen ? areActionsShown : isPlaying) ? (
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
