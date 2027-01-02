import { Signal } from '@preact/signals';
import { FunctionComponent } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';

import { useHeld } from '../hooks/use-held.js';
import { useHasPictures, useKeepsPlaying } from '../hooks/use-player.js';
import { flags$ } from '../util/flags.js';
import { followFrames } from '../util/frame-metadata.js';
import { playHLS } from '../util/hls.js';
import { getLiveStream, LiveStream } from '../util/live-stream.js';
import { logVideo } from '../util/shown-pictures.js';
import { logStream } from '../util/stream-log.js';
import { KnownMetadata } from '../util/stream-metadata.js';

type PlayerProps = {
  /** Whether the browser doesn't allow it to be played, see `onRefused`. */
  isRefused: boolean;
  isWanted: boolean;
  /** For what the tracker tells about the picture. */
  metadata$?: Signal<KnownMetadata | undefined>;
  onRefused: (isRefused: boolean) => void;
  onResize: (video: HTMLVideoElement) => void;
  /** Gets the video which shows pictures, as long as it does. */
  onShown: (video?: HTMLVideoElement) => void;
};

// Without a picture by WebRTC after that, there is HLS meanwhile. It's all the
// same why: nothing of WebRTC has to work for that, not even its errors.
const LATE_TIME = 10_000;

// cameras only send a whole picture from time to time, and it starts with one
const FIRST_PICTURE_TIME = 15_000;

// how long a video may take to show a picture which is already there
const SHOW_TIME = 4000;

// how long it may take by HLS, a stream may have to be made at first
const HLS_TIME = 20_000;

const HLS_RETRY_TIME = 3000;

// HLS can't go on without its video, so short interruptions are ignored
const HOLD_TIME = 3000;

const WebRTCPlayer: FunctionComponent<
  PlayerProps & { media?: MediaStream; stream: LiveStream; url: string }
> = ({
  isRefused,
  isWanted,
  media,
  metadata$,
  onRefused,
  onResize,
  onShown,
  stream,
  url,
}) => {
  const ref = useRef<HTMLVideoElement>(null);
  const hasPictures = useHasPictures(ref, url, onShown);

  useEffect(() => {
    const { current: video } = ref;
    if (!video || !media) return undefined;

    video.srcObject = media;

    const abort = new AbortController();
    if (metadata$) {
      const onMetadata = followFrames(video, metadata$, abort.signal);
      abort.signal.addEventListener('abort', stream.listen(onMetadata));
    }

    return () => {
      abort.abort();
      video.srcObject = null;
    };
  }, [media, metadata$, stream]);

  useKeepsPlaying(ref, url, isWanted, onRefused);

  // Without a picture, neither the connection nor the video is trusted: both
  // are replaced by new ones. If it's refused, those wouldn't be allowed either.
  const time = stream.hasPicture$.value ? SHOW_TIME : FIRST_PICTURE_TIME;

  useEffect(() => {
    if (hasPictures) stream.setShown();
    if (hasPictures || isRefused || !isWanted || !media) return undefined;

    const timeout = setTimeout(() => {
      if (ref.current) logVideo(ref.current, url, 'NOT SHOWN');
      stream.restart(`no picture shown after ${time / 1000} s`);
    }, time);

    return () => clearTimeout(timeout);
  }, [hasPictures, isRefused, isWanted, media, stream, time, url]);

  return (
    <video
      ref={ref}
      muted
      playsInline
      className="stream-video"
      data-playing={hasPictures ? '' : undefined}
      onResize={({ currentTarget }) => onResize(currentTarget)}
    />
  );
};

const HLSPlayer: FunctionComponent<
  PlayerProps & {
    /** Whether it's up to the browser, which Safari is able to. */
    isNative: boolean;
    onFailed: () => void;
    url: string;
  }
> = ({
  isNative,
  isRefused,
  isWanted,
  metadata$,
  onFailed,
  onRefused,
  onResize,
  onShown,
  url,
}) => {
  const ref = useRef<HTMLVideoElement>(null);
  const hasPictures = useHasPictures(ref, url, onShown);
  const [hasFailed, setFailed] = useState(false);

  useEffect(() => {
    const { current: video } = ref;
    if (!video) return undefined;

    const abort = new AbortController();
    const { signal } = abort;

    const onError = (reason: string) => {
      if (signal.aborted) return;

      logVideo(video, url, `failed, ${reason}`);
      setFailed(true);
    };

    logStream(url, isNative ? 'native HLS' : 'hls.js');
    if (isNative) {
      video.addEventListener(
        'error',
        () => onError(video.error?.message ?? ''),
        { signal },
      );
      video.src = url;
    } else {
      const onMetadata = metadata$ && followFrames(video, metadata$, signal);
      playHLS(video, url, { onError, onMetadata, signal }).catch((error) =>
        onError(String(error)),
      );
    }

    return () => {
      abort.abort();
      video.removeAttribute('src');
      video.load();
    };
  }, [isNative, metadata$, url]);

  useKeepsPlaying(ref, url, isWanted, onRefused);

  useEffect(() => {
    if ((hasPictures || isRefused) && !hasFailed) return undefined;

    const timeout = setTimeout(
      () => {
        if (!hasFailed && ref.current) logVideo(ref.current, url, 'NOT SHOWN');
        onFailed();
      },
      hasFailed ? HLS_RETRY_TIME : HLS_TIME,
    );

    return () => clearTimeout(timeout);
  }, [hasFailed, hasPictures, isRefused, onFailed, url]);

  return (
    <video
      ref={ref}
      muted
      playsInline
      className="stream-video"
      data-playing={hasPictures ? '' : undefined}
      onResize={({ currentTarget }) => onResize(currentTarget)}
    />
  );
};

const canPlayNatively = (): boolean =>
  document
    .createElement('video')
    .canPlayType('application/vnd.apple.mpegurl') !== '';

// What the last stream has found out about browser and network, for those to
// come. Each of them still tries WebRTC on its own.
let wasLate = false;

/** Whether something has been waited for too long. */
const useIsLate = (isWaiting: boolean, onLate: () => void) => {
  const [isLate, setLate] = useState(false);

  useEffect(() => {
    if (!isWaiting) {
      setLate(false);
      return undefined;
    }

    const timeout = setTimeout(
      () => {
        wasLate = true;
        setLate(true);
        onLate();
      },
      wasLate ? 0 : LATE_TIME,
    );

    return () => clearTimeout(timeout);
  }, [isWaiting, onLate]);

  return isLate;
};

/** What it was before, as long as `isKept`. */
const useKept = <T extends boolean | number | string | undefined>(
  value: T,
  isKept: boolean,
): T => {
  const [kept, setKept] = useState(value);
  if (!isKept && kept !== value) setKept(value);

  return isKept ? kept : value;
};

/**
 * Shows a stream by WebRTC, with hardly any delay. As long as that doesn't show
 * a picture, for whatever reason, it's shown by HLS after some time. Both have a
 * video of their own, and WebRTC takes over as soon as it has a picture.
 */
export const LiveVideo: FunctionComponent<
  PlayerProps & {
    /** Nothing is replaced then, the window would be closed. */
    isPictureInPicture: boolean;
    src: string;
  }
> = ({ isPictureInPicture, onShown, src, ...props }) => {
  const { isRefused, isWanted, metadata$ } = props;
  const { value: transport } = flags$.streamTransport;

  const hasMetadata = Boolean(metadata$);
  const stream = useMemo(
    () => getLiveStream(src, hasMetadata),
    [hasMetadata, src],
  );

  const [webRTCVideo, setWebRTCVideo] = useState<HTMLVideoElement>();
  const [hlsVideo, setHLSVideo] = useState<HTMLVideoElement>();
  const [hlsFailures, setHLSFailures] = useState(0);

  const isHeld = useHeld(isWanted, HOLD_TIME);
  const isLate = useIsLate(
    isHeld && !isRefused && !webRTCVideo && transport === null,
    useMemo(
      () => () => logStream(src, 'no picture by WebRTC, trying HLS'),
      [src],
    ),
  );

  useEffect(
    () => (isWanted && transport !== 'hls' ? stream.hold() : undefined),
    [isWanted, stream, transport],
  );

  useEffect(() => {
    if (webRTCVideo) wasLate = false;
  }, [webRTCVideo]);

  const video = webRTCVideo ?? hlsVideo;
  useEffect(() => onShown(video), [onShown, video]);

  const media = stream.media$.value;
  const hasHLS = useKept(
    isLate || (isHeld && transport === 'hls'),
    isPictureInPicture,
  );
  const hlsAttempt = useKept(hlsFailures, isPictureInPicture);
  const mediaId = useKept(media?.id, isPictureInPicture);

  return (
    <>
      {hasHLS ? (
        <HLSPlayer
          {...props}
          key={`hls ${hlsAttempt}`}
          isNative={hlsAttempt % 2 === 1 && canPlayNatively()}
          url={`${src}/stream/`}
          onFailed={() => setHLSFailures((failures) => failures + 1)}
          onShown={setHLSVideo}
        />
      ) : null}
      {mediaId ? (
        <WebRTCPlayer
          {...props}
          key={mediaId}
          media={media}
          stream={stream}
          url={`${src}/whep`}
          onShown={setWebRTCVideo}
        />
      ) : null}
    </>
  );
};
