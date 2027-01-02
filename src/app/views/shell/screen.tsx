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
  Stack,
  Symbol,
  Toolbar,
  useSizeClass,
  Viewport,
} from '@mrpelz/uikit-ish';
import { ComponentChildren, FunctionComponent } from 'preact';
import { useContext, useRef } from 'preact/hooks';

import {
  EditingContext,
  PageLayoutContext,
  useEditing,
  usePageLayout,
} from '../../hooks/use-card-layout.js';
import { RouteContext } from '../../hooks/use-route.js';
import { useScrollRestoration } from '../../hooks/use-scroll-restoration.js';
import { api } from '../../main.js';
import {
  isSidebarOpen$,
  setMenuVisible,
  setSidebarOpen,
} from '../../state/menu.js';
import { openStack, previousRoot$ } from '../../state/stacks.js';
import { t } from '../../state/translation.js';
import { isLoaded } from '../../util/background.js';
import { Readable } from '../readable.js';
import { PageBackground } from './background.js';
import { EditButton, EditingButtons } from './edit-buttons.js';

const MAP_PAGE = 'map';

const BackButton: FunctionComponent = () => (
  <Navigation.Back
    render={
      <Toolbar.Button
        aria-label={t(($) => $.back)}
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
      aria-label={t(($) => $.menu)}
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
      aria-label={t(($) => $[isMap ? 'back' : MAP_PAGE])}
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

/** A page with its bar, and with its title large above what's scrolled. */
export const Screen: FunctionComponent<{
  /** Stays above the page, at its bottom. */
  bottom?: ComponentChildren;
  /** It fills the page below the bar, instead of being scrolled. */
  isFilling?: boolean;
  overscroll?: ComponentChildren;
  /** The picture behind the page, if there is one. */
  picture?: string;
  title: ComponentChildren;
}> = ({ bottom, children, isFilling = false, overscroll, picture, title }) => {
  const isRoot = useContext(RouteContext).index === 0;
  const isOnPicture = picture ? isLoaded(picture) : false;
  const isOnline = api.isWebsocketOnline$.value;

  const scrollerRef = useRef<HTMLDivElement>(null);
  useScrollRestoration(scrollerRef);

  // the buttons for editing the cards of the page are in the toolbar
  const editing = useEditing();
  const pageLayout = usePageLayout();

  return (
    <EditingContext.Provider value={editing}>
      <PageLayoutContext.Provider value={pageLayout}>
        <Header.Root>
          {picture && !isRoot ? <PageBackground src={picture} /> : null}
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
              <Readable render={<Toolbar.Title />}>{title}</Readable>
              <Toolbar.Trailing>
                <ActivityIndicator
                  aria-label={t(($) => $.offline)}
                  color="var(--color-ui-label)"
                  display={isOnline ? 'finish-and-hide' : 'animate'}
                  size="small"
                />
                {editing.isEditing ? (
                  <EditingButtons />
                ) : (
                  <>
                    <EditButton />
                    {isRoot ? <MapButton /> : <MenuButton />}
                  </>
                )}
              </Toolbar.Trailing>
            </Toolbar.Root>
          </Viewport.BlockStart>
          {overscroll}
          <Page.Root
            ref={scrollerRef}
            // pulled down, it shows what's behind it (see `Viewport.Overscroll`)
            followsBounce
            background={isOnPicture ? 'none' : undefined}
            fill={isFilling}
          >
            {isFilling ? (
              <div>{children}</div>
            ) : (
              <>
                <Viewport.Padding edge="block-start" />
                <Readable render={<Header.LargeTitle />}>{title}</Readable>
                <Stack spacing="xLarge">{children}</Stack>
                <Viewport.Padding edge="block-end" />
              </>
            )}
          </Page.Root>
          {bottom}
        </Header.Root>
      </PageLayoutContext.Provider>
    </EditingContext.Provider>
  );
};
