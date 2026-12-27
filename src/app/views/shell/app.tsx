import { Drawer, Layout, useSizeClass } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import {
  isMenuVisible$,
  isSidebarOpen$,
  setMenuVisible,
  setSidebarOpen,
} from '../../state/menu.js';
import { isRoot$ } from '../../state/path.js';
import { getTranslationFallback } from '../../state/translation.js';
import { Pages } from './pages.js';
import { Sidebar } from './sidebar.js';

const SIDEBAR_SIZE = 300;

export const App: FunctionComponent = () => {
  const isCompact = useSizeClass() === 'compact';

  // on sub pages, swiping in from the edge goes back instead
  const isRoot = isRoot$.value;

  if (isCompact) {
    return (
      <>
        <Drawer.Root
          open={Boolean(isMenuVisible$.value)}
          onOpenChange={setMenuVisible}
        >
          {isRoot ? <Drawer.SwipeArea /> : null}
          <Drawer.Popup
            floating
            aria-label={getTranslationFallback('menu').value}
            size={SIDEBAR_SIZE}
          >
            <Sidebar />
          </Drawer.Popup>
        </Drawer.Root>
        <Pages />
      </>
    );
  }

  return (
    <Layout.Root>
      <Layout.Column
        closeOnDrag
        floating
        defaultSize={SIDEBAR_SIZE}
        open={isSidebarOpen$.value}
        onOpenChange={setSidebarOpen}
      >
        {isRoot ? <Layout.SwipeArea /> : null}
        <Sidebar />
      </Layout.Column>
      <Layout.Column clearFloating>
        <Pages />
      </Layout.Column>
    </Layout.Root>
  );
};
