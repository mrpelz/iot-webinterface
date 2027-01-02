import { sleep } from '@mrpelz/misc-utils/sleep';

import { OnFrame, readFrames } from './encoded-frames.js';
import { withTimeout } from './timeout.js';

// How long the server may take to answer: some streams are only made once
// somebody wants to see them, and it waits 15 s for that.
const ANSWER_TIME = 20_000;

// the server doesn't wait any longer
const CONNECT_TIME = 10_000;

const CHECK_TIME = 500;

// cameras only send a whole picture from time to time, and it starts with one
const FIRST_PICTURE_TIME = 15_000;

// from there on, they come all the time
const NEXT_PICTURE_TIME = 3000;

/** There's nothing to play, which has nothing to do with WebRTC. */
export class NoAnswerError extends Error {}

type OpenOptions = {
  onFrame?: OnFrame;
  /** Ends it. */
  signal: AbortSignal;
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

/** Sends what we can play, and gets what is played and from where (WHEP). */
const getAnswer = async (url: string, offer: string, signal: AbortSignal) => {
  try {
    return await withTimeout(request(url, offer, signal), ANSWER_TIME, url);
  } catch (error) {
    throw new NoAnswerError(url, { cause: error });
  }
};

/** Asks for a stream by WebRTC. From there on, the browser connects to it. */
export const openConnection = async (
  url: string,
  { onFrame, signal }: OpenOptions,
): Promise<{ connection: RTCPeerConnection; media: MediaStream }> => {
  const connection = new RTCPeerConnection();
  signal.addEventListener('abort', () => connection.close(), { once: true });

  const { receiver } = connection.addTransceiver('video', {
    direction: 'recvonly',
  });
  if (onFrame) readFrames(receiver, onFrame, signal);

  // our addresses aren't in there, as we reach the server, not it us
  const { sdp = '' } = await connection.createOffer();
  await connection.setLocalDescription({ sdp, type: 'offer' });

  await connection.setRemoteDescription({
    sdp: await getAnswer(url, sdp, signal),
    type: 'answer',
  });

  return { connection, media: new MediaStream([receiver.track]) };
};

/** Fails e.g. in the network of a hotel, which lets nothing but HTTP through. */
export const waitForConnection = (
  connection: RTCPeerConnection,
): Promise<void> =>
  withTimeout(
    new Promise((resolve) => {
      const check = () => {
        if (connection.connectionState === 'connected') resolve();
      };

      connection.addEventListener('connectionstatechange', check);
      check();
    }),
    CONNECT_TIME,
    'connection',
  );

const countPictures = async (connection: RTCPeerConnection) => {
  const stats = await connection.getStats();

  // there is only one track
  for (const { framesDecoded, type } of stats.values()) {
    if (type === 'inbound-rtp') return (framesDecoded ?? 0) as number;
  }

  return 0;
};

/**
 * Calls `onPicture` as pictures arrive, and waits until there are no more of
 * them. Browsers only tell so after a while, and not at all if it's the camera
 * that has stopped. It goes by the clock, as timers stand still while an app
 * sleeps: a connection that was lost meanwhile is noticed at once.
 */
export const followPictures = async (
  connection: RTCPeerConnection,
  onPicture: () => void,
  signal: AbortSignal,
): Promise<void> => {
  let pictures = 0;
  let waitsUntil = Date.now() + FIRST_PICTURE_TIME;

  while (!signal.aborted && Date.now() < waitsUntil) {
    // eslint-disable-next-line no-await-in-loop
    await sleep(CHECK_TIME);
    // eslint-disable-next-line no-await-in-loop
    const count = await withTimeout(
      countPictures(connection),
      NEXT_PICTURE_TIME,
      'statistics',
    ).catch(() => 0);

    if (count <= pictures) continue;

    pictures = count;
    waitsUntil = Date.now() + NEXT_PICTURE_TIME;
    onPicture();
  }
};
