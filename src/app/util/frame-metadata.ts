import { Signal } from '@preact/signals';

import { CLOCK_RATE, KnownMetadata, parseMetadata } from './stream-metadata.js';

// RTP starts again from 0 after that, in between it starts anywhere
const CLOCK_END = 2 ** 32;

// times calculated from seconds aren't exact, a frame takes 1500 at least
const CLOCK_TOLERANCE = 100;

// more than there is in what HLS has loaded in advance
const MAX_WAITING = 2000;

/** Adds what is only told from time to time, and holds until then. */
const withLastScene = (
  metadata: KnownMetadata,
  last?: KnownMetadata,
): KnownMetadata =>
  metadata.kind === 'camera' && last?.kind === 'camera'
    ? { ...metadata, scene: metadata.scene ?? last.scene }
    : metadata;

/** Metadata arrives before its picture is shown: here it waits for that. */
class MetadataQueue {
  private _waiting: { metadata: KnownMetadata; time: number }[] = [];

  add(time: number, text: string): void {
    const metadata = parseMetadata(text);
    if (!metadata) return;

    this._waiting.push({ metadata, time });
    if (this._waiting.length > MAX_WAITING) this._waiting.shift();
  }

  /** All up to the frame with a time, or all there is if that's not known. */
  take(frameTime?: number): KnownMetadata[] {
    const index =
      frameTime === undefined
        ? this._waiting.length - 1
        : this._waiting.findLastIndex(({ time }) => {
            const age = frameTime - time;

            return age >= -CLOCK_TOLERANCE && age < CLOCK_END / 2;
          });

    return this._waiting.splice(0, index + 1).map(({ metadata }) => metadata);
  }
}

/**
 * Keeps a signal at what the tracker tells about the frame which is shown.
 * Returns what takes the metadata of the frames to come.
 */
export const followFrames = (
  video: HTMLVideoElement,
  metadata$: Signal<KnownMetadata | undefined>,
  signal: AbortSignal,
): ((time: number, text: string) => void) => {
  const queue = new MetadataQueue();

  const show = (frameTime?: number) => {
    for (const metadata of queue.take(frameTime)) {
      metadata$.value = withLastScene(metadata, metadata$.peek());
    }
  };

  // by WebRTC, there is no `src`
  const getTime = (mediaTime: number, rtpTimestamp?: number) =>
    video.srcObject ? rtpTimestamp : mediaTime * CLOCK_RATE;

  const onFrame: VideoFrameRequestCallback = (
    _,
    { mediaTime, rtpTimestamp },
  ) => {
    if (signal.aborted) return;

    show(getTime(mediaTime, rtpTimestamp));
    video.requestVideoFrameCallback(onFrame);
  };
  video.requestVideoFrameCallback(onFrame);

  // e.g. in picture in picture, while the page can't be seen: nothing is told
  // about single frames then
  video.addEventListener(
    'timeupdate',
    () => {
      if (document.hidden) show(getTime(video.currentTime));
    },
    { signal },
  );

  signal.addEventListener(
    'abort',
    () => {
      metadata$.value = undefined;
    },
    { once: true },
  );

  return (time: number, text: string) => queue.add(time, text);
};
