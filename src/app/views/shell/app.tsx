import { Drawer, Layout, useSizeClass } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useState } from 'preact/hooks';

import {
  isMenuVisible$,
  isSidebarOpen$,
  setMenuVisible,
  setSidebarOpen,
} from '../../state/menu.js';
import { activeStack$ } from '../../state/stacks.js';
import { t } from '../../state/translation.js';
import { Background } from './background.js';
import { Sidebar } from './sidebar.js';
import { Stacks } from './stacks.js';

const SIDEBAR_SIZE = 300;

export const App: FunctionComponent = () => {
  const isCompact = useSizeClass() === 'compact';
  const [layout, setLayout] = useState<HTMLElement | null>(null);

  // above the root, swiping from the edges of the screen and the page goes back
  // instead of opening or closing the menu
  const isRoot = activeStack$.value?.length === 1;

  if (isCompact) {
    return (
      <>
        <Background />
        <Drawer.Root
          open={Boolean(isMenuVisible$.value)}
          onOpenChange={setMenuVisible}
        >
          {isRoot ? <Drawer.SwipeArea /> : null}
          <Drawer.Popup
            floating
            aria-label={t(($) => $.menu)}
            size={SIDEBAR_SIZE}
          >
            <Sidebar />
          </Drawer.Popup>
        </Drawer.Root>
        <Stacks />
      </>
    );
  }

  return (
    <>
      <Background />
      <Layout.Root ref={setLayout}>
        <Layout.Column
          floating
          closeOnDrag={isRoot}
          defaultSize={SIDEBAR_SIZE}
          open={isSidebarOpen$.value}
          onOpenChange={setSidebarOpen}
        >
          {isRoot ? <Layout.SwipeArea /> : null}
          <Sidebar />
        </Layout.Column>
        <Layout.Column clearFloating>
          <Stacks container={layout} />
        </Layout.Column>
      </Layout.Root>
    </>
  );
};
