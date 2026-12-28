import './background.css';

import {
  resampleBackdrops,
  useImageBackdropMarker,
  Viewport,
} from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useRef } from 'preact/hooks';

import { useCrossfade } from '../../hooks/use-crossfade.js';
import { isPage } from '../../state/navigation.js';
import { activeStack$ } from '../../state/stacks.js';
import { getBackground, setLoaded } from '../../util/background.js';

const Picture: FunctionComponent<{
  isShown: boolean;
  onError: () => void;
  onFaded: () => void;
  onLoad: () => void;
  src: string;
}> = ({ isShown, onError, onFaded, onLoad, src }) => {
  // tells what is placed on the picture how bright it is there
  const ref = useRef<HTMLImageElement>(null);
  useImageBackdropMarker(ref);

  return (
    <img
      ref={ref}
      alt=""
      className="background-picture"
      data-shown={isShown ? '' : undefined}
      src={src}
      onError={onError}
      onLoad={onLoad}
      onTransitionEnd={onFaded}
    />
  );
};

/**
 * The picture of the page which is open. It's behind all of them, so it can
 * fade from one to the next while the pages are switched at once.
 */
export const Background: FunctionComponent = () => {
  // what's above it (e.g. the page of a light) covers it
  const page = activeStack$.value?.findLast((route) => isPage(route));
  const { onError, onFaded, onLoad, pictures } = useCrossfade(
    page && getBackground(page),
  );

  return (
    <Viewport.Background>
      {pictures.map(({ isShown, src }) => (
        <Picture
          key={src}
          isShown={isShown}
          src={src}
          onError={() => onError(src)}
          onFaded={() => {
            onFaded(src);
            resampleBackdrops();
          }}
          onLoad={() => {
            onLoad(src);
            setLoaded(src);
          }}
        />
      ))}
    </Viewport.Background>
  );
};
