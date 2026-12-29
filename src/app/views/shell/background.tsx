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
import { activeRoot$ } from '../../state/stacks.js';
import { getBackground, isLoaded, setLoaded } from '../../util/background.js';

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
 * The picture of the page at the bottom of the stack. It's behind all of them,
 * so it can fade from one to the next while the stacks are switched at once.
 */
export const Background: FunctionComponent = () => {
  const { value: page } = activeRoot$;
  const { onError, onFaded, onLoad, pictures } = useCrossfade(
    page && isPage(page) ? getBackground(page) : undefined,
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

/** That of a page on top of others, which slides in and out together with it. */
export const PagePicture: FunctionComponent<{ src: string }> = ({ src }) => {
  const ref = useRef<HTMLImageElement>(null);
  useImageBackdropMarker(ref);

  return (
    <img
      ref={ref}
      alt=""
      className="page-picture"
      hidden={!isLoaded(src)}
      src={src}
      onLoad={() => {
        setLoaded(src);
        resampleBackdrops();
      }}
    />
  );
};
