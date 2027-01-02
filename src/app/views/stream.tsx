import './stream.css';

import { sfArrowDownRightAndArrowUpLeft } from '@bradleyhodges/sfsymbols/sfArrowDownRightAndArrowUpLeft';
import { sfArrowUpLeftAndArrowDownRight } from '@bradleyhodges/sfsymbols/sfArrowUpLeftAndArrowDownRight';
import { sfInsetFilledBottomrightRectangle } from '@bradleyhodges/sfsymbols/sfInsetFilledBottomrightRectangle';
import {
  ActivityIndicator,
  Button,
  Symbol,
  Typography,
} from '@mrpelz/uikit-ish';
import { Signal } from '@preact/signals';
import {
  ComponentChildren,
  createContext,
  FunctionComponent,
  RefObject,
} from 'preact';
import {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'preact/hooks';

import { useFullscreen } from '../hooks/use-fullscreen.js';
import { useInView } from '../hooks/use-in-view.js';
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
import { logStream } from '../util/stream-log.js';
import { KnownMetadata } from '../util/stream-metadata.js';
import { LiveVideo } from './live-video.js';
import { Readable } from './readable.js';

/** Streams in there are only looked at, also while nobody touches anything. */
export const PassiveStreams = createContext(false);

/** In fullscreen, there is only the picture at first, as on iOS. */
const useActionsShown = (isFullscreen: boolean) => {
  const [areShown, setShown] = useState(false);

  useEffect(() => setShown(false), [isFullscreen]);

  return [areShown, () => setShown((wereShown) => !wereShown)] as const;
};

const useIsSeen = (
  ref: RefObject<Element | null>,
  isPassive: boolean,
  src?: string,
) => {
  const isShown = useIsShown();
  const isInView = useInView(ref);

  const isScreensaverActive = isScreensaverActive$.value;
  const isVisible = isPassive ? isBrowserVisible$.value : isVisible$.value;

  const isSeen =
    isShown && isInView && isVisible && (isPassive || !isScreensaverActive);

  useEffect(() => {
    if (!src) return;

    logStream(src, isSeen ? 'seen' : 'not seen', {
      isInView,
      isScreensaverActive,
      isShown,
      isVisible,
    });
  }, [isInView, isScreensaverActive, isSeen, isShown, isVisible, src]);

  return isSeen;
};

/** Shows a stream elsewhere than on the page, once it has a picture. */
const Actions: FunctionComponent<{
  isFullscreen: boolean;
  onFullscreenClick: () => void;
  video?: HTMLVideoElement;
}> = ({ isFullscreen, onFullscreenClick, video }) => {
  const isPictureInPictureSupported = useIsPictureInPictureSupported(video);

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
            if (video) enterPictureInPicture(video);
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

/** As long as there is no picture, which may be up to whoever looks at it. */
const Waiting: FunctionComponent<{
  isRefused: boolean;
  onPlayClick: () => void;
}> = ({ isRefused, onPlayClick }) => (
  <div className="stream-loading">
    {isRefused ? (
      <Button.Root
        variant="glass"
        onClick={onPlayClick}
      >
        <Button.Label>{t(($) => $.touchToPlay)}</Button.Label>
      </Button.Root>
    ) : (
      <ActivityIndicator
        aria-label={t(($) => $.loading)}
        color="white"
      />
    )}
  </div>
);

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
  const [isPlaying, setPlaying] = useState(false);
  const [isRefused, setRefused] = useState(false);
  // the one which has a picture, or had it last
  const [video, setVideo] = useState<HTMLVideoElement>();

  const screenRef = useRef<HTMLDivElement>(null);

  const [isFullscreen, toggleFullscreen] = useFullscreen(screenRef);
  const [areActionsShown, toggleActions] = useActionsShown(isFullscreen);
  const isPictureInPicture = useIsPictureInPicture(video);

  const isPassive = useContext(PassiveStreams);
  const isSeen = useIsSeen(screenRef, isPassive, src);
  const isRunning = isPictureInPicture || isSeen;

  const onShown = useCallback(
    (shownVideo?: HTMLVideoElement) => {
      setPlaying(Boolean(shownVideo));
      // that in a window of its own stays the one
      if (shownVideo && !isPictureInPicture) setVideo(shownVideo);
    },
    [isPictureInPicture],
  );
  const onResize = useCallback(
    ({ videoHeight, videoWidth }: HTMLVideoElement) => {
      if (videoHeight > 0) setAspectRatio(videoWidth / videoHeight);
    },
    [],
  );

  useSubtitles(video, subtitles, isPictureInPicture);

  // what a browser refuses at first, it allows by a touch
  const playByTouch = () => {
    for (const refused of screenRef.current?.querySelectorAll('video') ?? []) {
      refused.play().catch(() => {
        // it's still refused
      });
    }
  };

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
        {src ? (
          <LiveVideo
            isPictureInPicture={isPictureInPicture}
            isWanted={isRunning}
            metadata$={metadata$}
            src={src}
            onRefused={setRefused}
            onResize={onResize}
            onShown={onShown}
          />
        ) : null}
        {overlay ? (
          <OverPicture aspectRatio={aspectRatio}>{overlay}</OverPicture>
        ) : null}
        <StreamText
          subtitle={subtitle}
          title={title}
        >
          {children}
        </StreamText>
        {src && !isPassive ? (
          <button
            aria-expanded={isFullscreen ? areActionsShown : undefined}
            aria-label={t(($) => $[isFullscreen ? 'controls' : 'fullscreen'])}
            className="stream-button"
            type="button"
            onClick={isFullscreen ? toggleActions : toggleFullscreen}
          />
        ) : null}
        {src && isRunning && !isPlaying ? (
          <Waiting
            isRefused={isRefused}
            onPlayClick={playByTouch}
          />
        ) : null}
        {!isPassive && title && (isFullscreen ? areActionsShown : isPlaying) ? (
          <Actions
            isFullscreen={isFullscreen}
            video={video}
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
