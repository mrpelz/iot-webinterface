import { useCallback, useEffect, useState } from 'preact/hooks';

type Picture = { isShown: boolean; src: string };

/**
 * The pictures to be rendered while one fades into the next, the last one on
 * top. In the end it's only the current one, or none.
 */
export const useCrossfade = (
  src?: string,
): {
  onError: (src: string) => void;
  onFaded: (src: string) => void;
  onLoad: (src: string) => void;
  pictures: Picture[];
} => {
  const [pictures, setPictures] = useState<Picture[]>([]);

  useEffect(() => {
    setPictures((old) => {
      const index = old.findIndex((picture) => picture.src === src);

      // what's above the current one fades out, or everything if there is none
      if (!src || index !== -1) {
        return old.map((picture, position) =>
          position > index ? { ...picture, isShown: false } : picture,
        );
      }

      return [...old, { isShown: false, src }];
    });
  }, [src]);

  return {
    // not every page has a picture
    onError: useCallback(
      (failed) =>
        setPictures((old) =>
          old
            .filter((picture) => picture.src !== failed)
            .map((picture) => ({ ...picture, isShown: false })),
        ),
      [],
    ),
    // covered by it, those below aren't needed any longer
    onFaded: useCallback(
      (faded) =>
        setPictures((old) => {
          const index = old.findIndex((picture) => picture.src === faded);

          return old[index]?.isShown
            ? old.slice(index)
            : old.filter((picture) => picture.src !== faded);
        }),
      [],
    ),
    onLoad: useCallback(
      (loaded) =>
        setPictures((old) =>
          old.map((picture) =>
            picture.src === loaded ? { ...picture, isShown: true } : picture,
          ),
        ),
      [],
    ),
    pictures,
  };
};
