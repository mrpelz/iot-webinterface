import { sleep } from '@mrpelz/misc-utils/sleep';

import { OnFrame, readFrames } from './encoded-frames.js';
import { withTimeout } from './timeout.js';

// How long the server may take to answer: some streams are only made once
// somebody wants to see them, and it waits 15 s for that.
const ANSWER_TIME = 20_000;

// from there on, it's only about the network
const CONNECT_TIME = 5000;

const CHECK_TIME = 1000;

// without any data in that many checks, a stream has ended
const MAX_SILENT_CHECKS = 3;

/** There's nothing to play, which has nothing to do with WebRTC. */
export class NoAnswerError extends Error {}

type ConnectOptions = {
  onFrame?: OnFrame;
  /** Ends it. */
  signal: AbortSignal;
};

const waitForTrack = (connection: RTCPeerConnection) =>
  new Promise<MediaStreamTrack>((resolve) => {
    connection.addEventListener('track', ({ track }) => resolve(track));
  });

const waitForConnection = (connection: RTCPeerConnection) =>
  new Promise<void>((resolve) => {
    connection.addEventListener('connectionstatechange', () => {
      if (connection.connectionState === 'connected') resolve();
    });
  });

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

/** Sends what we can play, and gets what is played and from where (WHEP). */
const getAnswer = async (url: string, offer: string, signal: AbortSignal) => {
  try {
    return await withTimeout(request(url, offer, signal), ANSWER_TIME, url);
  } catch (error) {
    throw new NoAnswerError(url, { cause: error });
  }
};

/**
 * Connects to a stream by WebRTC. The first picture comes some time after that:
 * with the next one that the camera sends as a whole.
 */
export const connect = async (
  url: string,
  { onFrame, signal }: ConnectOptions,
): Promise<{ connection: RTCPeerConnection; media: MediaStream }> => {
  const connection = new RTCPeerConnection();
  signal.addEventListener('abort', () => connection.close(), { once: true });

  const { receiver } = connection.addTransceiver('video', {
    direction: 'recvonly',
  });
  if (onFrame) readFrames(receiver, onFrame, signal);

  const trackPromise = waitForTrack(connection);
  const connectionPromise = waitForConnection(connection);

  // our addresses aren't in there, as we reach the server, not it us
  const { sdp = '' } = await connection.createOffer();
  await connection.setLocalDescription({ sdp, type: 'offer' });

  await connection.setRemoteDescription({
    sdp: await getAnswer(url, sdp, signal),
    type: 'answer',
  });

  // fails e.g. in the network of a hotel, which lets nothing but HTTP through
  await withTimeout(connectionPromise, CONNECT_TIME, url);

  return { connection, media: new MediaStream([await trackPromise]) };
};

const getReceivedBytes = async (connection: RTCPeerConnection) => {
  const stats = await connection.getStats();

  // there is only one track
  for (const { bytesReceived, type } of stats.values()) {
    if (type === 'inbound-rtp') return bytesReceived as number;
  }

  return 0;
};

/**
 * Waits until nothing arrives anymore. The browser only tells so after a while,
 * and not at all if it's the camera that has stopped.
 */
export const waitForSilence = async (
  connection: RTCPeerConnection,
  signal: AbortSignal,
): Promise<void> => {
  let lastBytes = 0;
  let silentChecks = 0;

  while (!signal.aborted && silentChecks < MAX_SILENT_CHECKS) {
    // eslint-disable-next-line no-await-in-loop
    await sleep(CHECK_TIME);
    // eslint-disable-next-line no-await-in-loop
    const bytes = await getReceivedBytes(connection);

    silentChecks = bytes > lastBytes ? 0 : silentChecks + 1;
    lastBytes = bytes;
  }
};
