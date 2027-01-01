import { readFrames } from './encoded-frames.js';
import { CLOCK_RATE, METADATA_UUID, readMetadata } from './stream-metadata.js';
import { withTimeout } from './timeout.js';

type PlayOptions = {
  /** Called if it ends or fails, once there was a picture. */
  onEnd: () => void;
  /** Called with what the tracker tells about a frame, before it's shown. */
  onMetadata?: (time: number, text: string) => void;
  /** Ends it. */
  signal: AbortSignal;
};

// How long it may take until the server has something to show: some streams are
// only made once somebody wants to see them.
const START_TIME = 30_000;

// How long it may take from there to a picture by WebRTC. That's only for the
// network, and for the next complete picture of the camera.
const PICTURE_TIME = 6000;

// without any data for that long, a stream by WebRTC has ended
const STALLED_TIME = 3000;

const waitForPicture = (
  video: HTMLVideoElement,
  signal: AbortSignal,
): Promise<unknown> =>
  new Promise((resolve) => {
    video.addEventListener('playing', resolve, { once: true, signal });
  });

const play = (video: HTMLVideoElement) => {
  video.play().catch(() => {
    // e.g. as it ended meanwhile
  });
};

const getReceivedBytes = async (connection: RTCPeerConnection) => {
  const stats = await connection.getStats();

  // there is only one track
  for (const { bytesReceived, type } of stats.values()) {
    if (type === 'inbound-rtp') return bytesReceived as number;
  }

  return 0;
};

/** The server has answered, but the network lets nothing else through. */
export class BlockedError extends Error {}

/**
 * Plays a stream by WebRTC, from an endpoint for WHEP: we send what we can
 * play, and get what is played and from where. Resolves with the picture.
 */
export const playWebRTC = async (
  video: HTMLVideoElement,
  url: string,
  { onEnd, onMetadata, signal }: PlayOptions,
): Promise<void> => {
  const connection = new RTCPeerConnection();
  signal.addEventListener('abort', () => connection.close(), { once: true });

  const { receiver } = connection.addTransceiver('video', {
    direction: 'recvonly',
  });
  if (onMetadata) {
    readFrames(
      receiver,
      (rtpTimestamp, data) => {
        const text = readMetadata(data);
        if (text) onMetadata(rtpTimestamp, text);
      },
      signal,
    );
  }

  connection.addEventListener('track', ({ track }) => {
    video.srcObject = new MediaStream([track]);
    play(video);
  });

  await connection.setLocalDescription();

  // As plain text, no permission (CORS preflight) is needed for the request:
  // the proxy sets the type which MediaMTX wants. Nor does it have to know our
  // addresses, as it can be reached by us.
  const response = await withTimeout(
    fetch(url, {
      body: connection.localDescription?.sdp,
      credentials: 'include',
      method: 'POST',
      signal,
    }),
    START_TIME,
    url,
  );
  if (!response.ok) throw new Error(`${url}: ${response.status}`);

  const picture = waitForPicture(video, signal);
  await connection.setRemoteDescription({
    sdp: await response.text(),
    type: 'answer',
  });

  try {
    await withTimeout(picture, PICTURE_TIME, url);
  } catch (error) {
    if (connection.connectionState === 'connected') throw error;

    throw new BlockedError('no connection', { cause: error });
  }

  // the browser would only tell after a while, with the last picture still there
  let lastBytes = 0;
  const interval = setInterval(async () => {
    const bytes = await getReceivedBytes(connection);
    if (bytes === lastBytes) onEnd();
    lastBytes = bytes;
  }, STALLED_TIME);
  signal.addEventListener('abort', () => clearInterval(interval), {
    once: true,
  });
};

/** Plays a stream by HLS. Resolves with the picture. */
export const playHLS = async (
  video: HTMLVideoElement,
  url: string,
  { onEnd, onMetadata, signal }: PlayOptions,
): Promise<void> => {
  const picture = waitForPicture(video, signal);
  video.addEventListener('error', onEnd, { signal });

  const { default: HLS } = await import(/* webpackChunkName: "hls" */ 'hls.js');
  if (signal.aborted || !HLS.isSupported()) return;

  const player = new HLS({
    ignorePlaylistParsingErrors: true,
    // the only one there is on an iPhone, since iOS 17.1
    preferManagedMediaSource: true,
    xhrSetup: (xhr) => {
      xhr.withCredentials = true;
    },
  });
  signal.addEventListener('abort', () => player.destroy(), { once: true });

  player.on(HLS.Events.ERROR, (_, { fatal }) => {
    if (fatal) onEnd();
  });

  player.on(HLS.Events.FRAG_PARSING_USERDATA, (_, { samples }) => {
    for (const { pts, userData, uuid } of samples) {
      if (uuid === METADATA_UUID && userData) {
        onMetadata?.(pts * CLOCK_RATE, userData);
      }
    }
  });

  player.loadSource(url);
  player.attachMedia(video);

  play(video);
  await withTimeout(picture, START_TIME, url);
};
