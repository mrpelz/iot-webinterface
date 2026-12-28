import './stream.css';

import { sfPauseFill } from '@bradleyhodges/sfsymbols/sfPauseFill';
import { ActivityIndicator, Symbol, Typography } from '@mrpelz/uikit-ish';
import { ComponentChildren, FunctionComponent } from 'preact';
import { useRef, useState } from 'preact/hooks';

import { useCues } from '../hooks/use-cues.js';
import { useInView } from '../hooks/use-in-view.js';
import { useLiveVideo } from '../hooks/use-live-video.js';
import { useIsShown } from '../hooks/use-route.js';
import { useStill } from '../hooks/use-still.js';
import { TextKey } from '../i18n/main.js';
import { isFocused$ } from '../state/focus.js';
import { isScreensaverActive$ } from '../state/screensaver.js';
import { t } from '../state/translation.js';
import { Readable } from './readable.js';

/**
 * What a camera sees right now. It runs as long as it can be seen, a press
 * pauses it. Until there is a picture, a still is shown if there are any.
 */
export const Stream: FunctionComponent<{
  isPortrait?: boolean;
  /** Without it, there is nothing to be seen right now. */
  src?: string;
  still?: string;
  subtitle?: ComponentChildren;
  title: ComponentChildren;
}> = ({ isPortrait = false, src, still, subtitle, title }) => {
  const [isPaused, setPaused] = useState(false);

  const frameRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const isInView = useInView(frameRef);
  const isSeen = useIsShown() && isInView && !isScreensaverActive$.value;
  const isRunning = isSeen && isFocused$.value && !isPaused;

  const isPlaying = useLiveVideo(videoRef, isRunning ? src : undefined);
  const lines = useCues(videoRef);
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
      <figcaption className="stream-caption">
        <span className="stream-title">{title}</span>
        {subtitle}
      </figcaption>
      {isPlaying && lines.length > 0 ? (
        <p className="stream-lines">{lines.join('\n')}</p>
      ) : null}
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
