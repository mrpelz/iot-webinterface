import { OnFrame, readFrames } from './encoded-frames.js';
import { logStream } from './stream-log.js';
import { withTimeout } from './timeout.js';

// for what the browser does on its own
const STEP_TIME = 5000;

// How long the server may take to answer: some streams are only made once
// somebody wants to see them, and it waits 15 s for that.
const ANSWER_TIME = 20_000;

// the server doesn't wait any longer
const CONNECT_TIME = 10_000;

type Options = {
  onFrame?: OnFrame;
  /** Ends it. */
  signal: AbortSignal;
};

/** What there is to know about a connection if there is no picture. */
type Stats = {
  decoded?: number;
  keyFrames?: number;
  lost?: number;
  packets?: number;
  received?: number;
};

const request = async (url: string, body: string, signal: AbortSignal) => {
  // As plain text, no permission (CORS preflight) is needed for the request:
  // the proxy sets the type which MediaMTX wants.
  const response = await fetch(url, {
    body,
    credentials: 'include',
    method: 'POST',
    signal,
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${response.status} ${text}`);

  return text;
};

const waitForConnection = (connection: RTCPeerConnection) =>
  new Promise<void>((resolve, reject) => {
    const check = () => {
      if (connection.connectionState === 'connected') {
        resolve();
      } else if (connection.connectionState === 'failed') {
        reject(new Error('connection: failed'));
      }
    };

    connection.addEventListener('connectionstatechange', check);
    check();
  });

/**
 * Connects to a stream by WebRTC (WHEP): we send what we can play, and get what
 * is played and from where. None of the steps is waited for forever, as
 * browsers don't always tell if something went wrong.
 */
export const connect = async (
  url: string,
  { onFrame, signal }: Options,
): Promise<{ connection: RTCPeerConnection; media: MediaStream }> => {
  const step = async <T>(name: string, promise: Promise<T>, time: number) => {
    const start = Date.now();
    const result = await withTimeout(promise, time, name, signal);
    logStream(url, name, { took: (Date.now() - start) / 1000 });

    return result;
  };

  const connection = new RTCPeerConnection();
  signal.addEventListener('abort', () => connection.close(), { once: true });
  connection.addEventListener('iceconnectionstatechange', () =>
    logStream(url, `ICE ${connection.iceConnectionState}`),
  );

  const { receiver } = connection.addTransceiver('video', {
    direction: 'recvonly',
  });
  if (onFrame) readFrames(receiver, onFrame, signal);

  // our addresses aren't in there, as we reach the server, not it us
  const { sdp = '' } = await step('offer', connection.createOffer(), STEP_TIME);
  await step(
    'local description',
    connection.setLocalDescription({ sdp, type: 'offer' }),
    STEP_TIME,
  );

  const answer = await step('answer', request(url, sdp, signal), ANSWER_TIME);
  await step(
    'remote description',
    connection.setRemoteDescription({ sdp: answer, type: 'answer' }),
    STEP_TIME,
  );

  // fails e.g. in the network of a hotel, which lets nothing but HTTP through
  await step('connected', waitForConnection(connection), CONNECT_TIME);

  return { connection, media: new MediaStream([receiver.track]) };
};

/** Resolves once a connection is lost, which browsers only tell after a while. */
export const waitForEnd = (
  connection: RTCPeerConnection,
  signal: AbortSignal,
): Promise<void> =>
  new Promise((resolve) => {
    signal.addEventListener('abort', () => resolve(), { once: true });
    connection.addEventListener('connectionstatechange', () => {
      if (connection.connectionState === 'failed') resolve();
    });
  });

export const getStats = async (
  connection: RTCPeerConnection,
): Promise<Stats> => {
  const stats = await withTimeout(connection.getStats(), STEP_TIME, 'stats');

  // there is only one track
  for (const entry of stats.values()) {
    if (entry.type === 'inbound-rtp') {
      return {
        decoded: entry.framesDecoded,
        keyFrames: entry.keyFramesDecoded,
        lost: entry.packetsLost,
        packets: entry.packetsReceived,
        received: entry.framesReceived,
      };
    }
  }

  return {};
};
