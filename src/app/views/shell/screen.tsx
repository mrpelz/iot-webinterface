import './screen.css';

import { sfArrowUturnBackward } from '@bradleyhodges/sfsymbols/sfArrowUturnBackward';
import { sfChevronBackward } from '@bradleyhodges/sfsymbols/sfChevronBackward';
import { sfInsetFilledLeadingthirdRectangle } from '@bradleyhodges/sfsymbols/sfInsetFilledLeadingthirdRectangle';
import { sfListBullet } from '@bradleyhodges/sfsymbols/sfListBullet';
import { sfMap } from '@bradleyhodges/sfsymbols/sfMap';
import {
  ActivityIndicator,
  Button,
  Header,
  Navigation,
  Page,
  Symbol,
  Toolbar,
  useImageBackdropMarker,
  useSizeClass,
  Viewport,
} from '@mrpelz/uikit-ish';
import { ComponentChildren, FunctionComponent } from 'preact';
import { useContext, useRef, useState } from 'preact/hooks';

import { RouteContext } from '../../hooks/use-route.js';
import { api } from '../../main.js';
import {
  isSidebarOpen$,
  setMenuVisible,
  setSidebarOpen,
} from '../../state/menu.js';
import { openStack, previousRoot$ } from '../../state/stacks.js';
import { getTranslationFallback } from '../../state/translation.js';

const MAP_PAGE = 'map';

const BackButton: FunctionComponent = () => (
  <Navigation.Back
    render={
      <Toolbar.Button
        aria-label={getTranslationFallback('back').value}
        shape="circle"
      />
    }
  >
    <Button.Icon>
      <Symbol icon={sfChevronBackward} />
    </Button.Icon>
  </Navigation.Back>
);

const MenuButton: FunctionComponent = () => {
  const isCompact = useSizeClass() === 'compact';

  if (!isCompact && isSidebarOpen$.value) return null;

  return (
    <Toolbar.Button
      aria-label={getTranslationFallback('menu').value}
      shape="circle"
      onClick={() => (isCompact ? setMenuVisible(true) : setSidebarOpen(true))}
    >
      <Button.Icon>
        <Symbol
          icon={isCompact ? sfListBullet : sfInsetFilledLeadingthirdRectangle}
        />
      </Button.Icon>
    </Toolbar.Button>
  );
};

const MapButton: FunctionComponent = () => {
  const isMap = useContext(RouteContext).root === MAP_PAGE;

  return (
    <Toolbar.Button
      aria-label={getTranslationFallback(isMap ? 'back' : MAP_PAGE).value}
      shape="circle"
      onClick={() =>
        openStack(isMap ? (previousRoot$.value ?? MAP_PAGE) : MAP_PAGE)
      }
    >
      <Button.Icon>
        <Symbol icon={isMap ? sfArrowUturnBackward : sfMap} />
      </Button.Icon>
    </Toolbar.Button>
  );
};

export const Screen: FunctionComponent<{
  picture?: string;
  title: ComponentChildren;
}> = ({ children, picture, title }) => {
  const isRoot = useContext(RouteContext).index === 0;
  const isOnline = api.isWebsocketOnline$.value;

  // not every page has a picture, so only show it after it could be loaded
  const [hasPicture, setHasPicture] = useState(false);

  // titles are placed directly on the picture, choose their color accordingly
  const pictureRef = useRef<HTMLImageElement>(null);
  const { titles } = useImageBackdropMarker(pictureRef, {
    areas: { titles: [0, 0, 1, 0.2] },
  });
  const titleColorScheme =
    hasPicture && titles ? { bright: 'light', dim: 'dark' }[titles] : undefined;

  return (
    <Header.Root>
      {picture ? (
        <Viewport.Background>
          <img
            ref={pictureRef}
            alt=""
            className="screen-picture"
            src={picture}
            onLoad={() => setHasPicture(true)}
          />
        </Viewport.Background>
      ) : null}
      <Viewport.BlockStart
        data-color-scheme={titleColorScheme}
        edgeTint={isOnline ? undefined : 'var(--color-ui-system-red)'}
      >
        <Toolbar.Root placement="block-start">
          <Toolbar.Leading>
            {isRoot ? <MenuButton /> : <BackButton />}
          </Toolbar.Leading>
          <Toolbar.Title>{title}</Toolbar.Title>
          <Toolbar.Trailing>
            <ActivityIndicator
              aria-label={getTranslationFallback('offline').value}
              color="var(--color-ui-label)"
              display={isOnline ? 'finish-and-hide' : 'animate'}
              size="small"
            />
            {isRoot ? <MapButton /> : <MenuButton />}
          </Toolbar.Trailing>
        </Toolbar.Root>
      </Viewport.BlockStart>
      <Page.Root
        className="screen-page"
        data-has-picture={hasPicture ? '' : undefined}
      >
        <Viewport.Padding edge="block-start" />
        <Header.LargeTitle data-color-scheme={titleColorScheme}>
          {title}
        </Header.LargeTitle>
        {children}
        <Viewport.Padding edge="block-end" />
      </Page.Root>
    </Header.Root>
  );
};
