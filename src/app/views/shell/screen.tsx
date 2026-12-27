import './screen.css';

import { sfArrowUturnBackward } from '@bradleyhodges/sfsymbols/sfArrowUturnBackward';
import { sfCheckmark } from '@bradleyhodges/sfsymbols/sfCheckmark';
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

import { EditingContext } from '../../hooks/use-card-layout.js';
import { RouteContext } from '../../hooks/use-route.js';
import { api } from '../../main.js';
import {
  isSidebarOpen$,
  setMenuVisible,
  setSidebarOpen,
} from '../../state/menu.js';
import { openStack, previousRoot$ } from '../../state/stacks.js';
import { getTranslationFallback } from '../../state/translation.js';
import { Readable } from '../readable.js';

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

const DoneButton: FunctionComponent<{ onDone: () => void }> = ({ onDone }) => (
  <Toolbar.Button
    prominent
    aria-label={getTranslationFallback('done').value}
    shape="circle"
    onClick={onDone}
  >
    <Button.Icon>
      <Symbol icon={sfCheckmark} />
    </Button.Icon>
  </Toolbar.Button>
);

const Picture: FunctionComponent<{
  isShown: boolean;
  onLoad: () => void;
  src: string;
}> = ({ isShown, onLoad, src }) => {
  // tells what is placed on the picture how bright it is there
  const ref = useRef<HTMLImageElement>(null);
  useImageBackdropMarker(ref);

  return (
    <img
      ref={ref}
      alt=""
      className="screen-picture"
      data-shown={isShown ? '' : undefined}
      src={src}
      onLoad={onLoad}
    />
  );
};

export const Screen: FunctionComponent<{
  overscroll?: ComponentChildren;
  picture?: string;
  title: ComponentChildren;
}> = ({ children, overscroll, picture, title }) => {
  const isRoot = useContext(RouteContext).index === 0;
  const isOnline = api.isWebsocketOnline$.value;

  // not every page has a picture, so only show it after it could be loaded
  const [hasPicture, setHasPicture] = useState(false);

  // starts below the cards of a page, but has to be at hand to be ended
  const editing = useState(false);
  const [isEditing, setEditing] = editing;

  return (
    <Header.Root>
      {picture ? (
        <Viewport.Background>
          <Picture
            isShown={hasPicture}
            src={picture}
            onLoad={() => setHasPicture(true)}
          />
        </Viewport.Background>
      ) : null}
      <Viewport.BlockStart
        edgeTint={isOnline ? undefined : 'var(--color-ui-system-red)'}
      >
        <Toolbar.Root
          context="adaptive"
          placement="block-start"
        >
          <Toolbar.Leading>
            {isRoot ? <MenuButton /> : <BackButton />}
          </Toolbar.Leading>
          <Toolbar.Title>
            <Readable>{title}</Readable>
          </Toolbar.Title>
          <Toolbar.Trailing>
            <ActivityIndicator
              aria-label={getTranslationFallback('offline').value}
              color="var(--color-ui-label)"
              display={isOnline ? 'finish-and-hide' : 'animate'}
              size="small"
            />
            {(() => {
              if (isEditing) {
                return <DoneButton onDone={() => setEditing(false)} />;
              }

              return isRoot ? <MapButton /> : <MenuButton />;
            })()}
          </Toolbar.Trailing>
        </Toolbar.Root>
      </Viewport.BlockStart>
      {overscroll}
      <Page.Root
        className="screen-page"
        data-has-picture={hasPicture ? '' : undefined}
      >
        <Viewport.Padding edge="block-start" />
        <Header.LargeTitle>
          <Readable>{title}</Readable>
        </Header.LargeTitle>
        <EditingContext.Provider value={editing}>
          {children}
        </EditingContext.Provider>
        <Viewport.Padding edge="block-end" />
      </Page.Root>
    </Header.Root>
  );
};
