import { RefObject } from 'preact';
import { useEffect, useState } from 'preact/hooks';

const getLines = (track: TextTrack) => {
  // each one replaces those before
  const cue = Array.from(track.activeCues ?? []).at(-1) as VTTCue | undefined;

  // without the markup in there
  return (cue?.getCueAsHTML().textContent ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
};

// it's read nevertheless, unlike one which is `disabled`
const hide = (track: TextTrack) => {
  if (track.mode !== 'hidden') track.mode = 'hidden';
};

/**
 * What the text track of a video says right now, line by line. The browser
 * doesn't show it by itself then.
 */
export const useCues = (ref: RefObject<HTMLVideoElement | null>): string[] => {
  const [lines, setLines] = useState<string[]>([]);

  useEffect(() => {
    const tracks = ref.current?.textTracks;
    if (!tracks) return undefined;

    const abort = new AbortController();
    const { signal } = abort;

    const watched = new Set<TextTrack>();

    const watch = () => {
      for (const track of tracks) {
        if (!['captions', 'subtitles'].includes(track.kind)) continue;

        hide(track);
        if (watched.has(track)) continue;

        watched.add(track);
        track.addEventListener('cuechange', () => setLines(getLines(track)), {
          signal,
        });
      }
    };

    watch();
    for (const type of ['addtrack', 'change']) {
      tracks.addEventListener(type, watch, { signal });
    }

    return () => abort.abort();
  }, [ref]);

  return lines;
};
