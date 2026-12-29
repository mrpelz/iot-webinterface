import './background.css';

import { useImageBackdropMarker, Viewport } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useRef } from 'preact/hooks';

import { isPage } from '../../state/navigation.js';
import { activeRoot$ } from '../../state/stacks.js';
import { getBackground, setLoaded } from '../../util/background.js';

const Picture: FunctionComponent<{ src?: string }> = ({ src }) => {
  // tells what is placed on the picture how bright it is there
  const ref = useRef<HTMLImageElement>(null);
  useImageBackdropMarker(ref);

  // not every page has one: then, there is just the color
  return (
    <div className="picture">
      {src ? (
        <img
          ref={ref}
          alt=""
          src={src}
          onLoad={() => setLoaded(src)}
        />
      ) : null}
    </div>
  );
};

/**
 * The picture of the page at the bottom of the stack. It's behind all of them,
 * so it can fade from one to the next while the stacks are switched at once.
 */
export const Background: FunctionComponent = () => {
  const { value: page } = activeRoot$;
  const src = page && isPage(page) ? getBackground(page) : undefined;

  return (
    <Viewport.Background>
      <Picture
        key={src ?? 'none'}
        src={src}
      />
    </Viewport.Background>
  );
};

/** That of a page on top of others, which slides in and out together with it. */
export const PageBackground: FunctionComponent<{ src: string }> = ({ src }) => (
  <Viewport.Background>
    <Picture src={src} />
  </Viewport.Background>
);
