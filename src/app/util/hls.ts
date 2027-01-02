import type { OnMetadata } from './live-stream.js';
import { CLOCK_RATE, METADATA_UUID } from './stream-metadata.js';

type PlayOptions = {
  /** Called if it fails. */
  onError: (reason: string) => void;
  onMetadata?: OnMetadata;
  /** Ends it. */
  signal: AbortSignal;
};

/** Plays a stream by HLS: several seconds late, but it only needs HTTP. */
export const playHLS = async (
  video: HTMLVideoElement,
  url: string,
  { onError, onMetadata, signal }: PlayOptions,
): Promise<void> => {
  const { default: HLS } = await import(/* webpackChunkName: "hls" */ 'hls.js');
  if (signal.aborted) return;
  if (!HLS.isSupported()) throw new Error('hls.js: not supported');

  const player = new HLS({
    ignorePlaylistParsingErrors: true,
    // the only one there is on an iPhone, since iOS 17.1
    preferManagedMediaSource: true,
    xhrSetup: (xhr) => {
      xhr.withCredentials = true;
    },
  });
  signal.addEventListener('abort', () => player.destroy(), { once: true });

  player.on(HLS.Events.ERROR, (_, { details, error, fatal }) => {
    if (fatal) onError(`${details}, ${error.message}`);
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
};
