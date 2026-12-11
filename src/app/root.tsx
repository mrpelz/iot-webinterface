/* eslint-disable no-nested-ternary */
import './root.css';
import './hooks/use-api.js';
import './state/background.js';
import './state/focus.js';
import './state/menu.js';
import './state/navigation.js';
import './state/path.js';
import './state/screensaver.js';
import './state/scroll-effects.js';
import './state/theme.js';
import './state/translation.js';
import './state/visibility.js';

import { sfGearshape } from '@bradleyhodges/sfsymbols/sfGearshape';
import { sfInsetFilledLeadinghalfArrowLeadingRectangle } from '@bradleyhodges/sfsymbols/sfInsetFilledLeadinghalfArrowLeadingRectangle';
import { sfInsetFilledLeadingthirdRectangle } from '@bradleyhodges/sfsymbols/sfInsetFilledLeadingthirdRectangle';
import { sfListBullet } from '@bradleyhodges/sfsymbols/sfListBullet';
import { sfRepeat } from '@bradleyhodges/sfsymbols/sfRepeat';
import { sfSquare } from '@bradleyhodges/sfsymbols/sfSquare';
import {
  Button,
  Drawer,
  Header,
  Layout,
  List,
  Page,
  Settings,
  Sidebar,
  Styles,
  Symbol,
  Toolbar,
  useCreateDrawerHandle,
  useFocusShiftPrevention,
  useInputZoomPrevention,
  useSizeClass,
  Viewport,
} from '@mrpelz/uikit-ish';
import { FunctionComponent, render as preactRender } from 'preact';
import { Dispatch, StateUpdater, useCallback, useState } from 'preact/hooks';

import { pkgName, pkgVersion } from './env.js';
import { swProxy } from './sw.js';

const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches ||
  (navigator as { standalone?: boolean }).standalone === true;

export const Sidebar_: FunctionComponent<{
  setIsSidebarOpen?: Dispatch<StateUpdater<boolean>>;
}> = ({ setIsSidebarOpen }) => (
  <Sidebar.Root aria-label="Sidebar">
    <Header.Root>
      {setIsSidebarOpen ? (
        <Viewport.BlockStart>
          <Sidebar.Toolbar>
            <Button.Root
              tint="var(--uikit-glass-content)"
              variant="borderless"
              onClick={() => setIsSidebarOpen(false)}
            >
              <Button.Icon>
                <Symbol icon={sfInsetFilledLeadinghalfArrowLeadingRectangle} />
              </Button.Icon>
            </Button.Root>
          </Sidebar.Toolbar>
        </Viewport.BlockStart>
      ) : null}
      <Page.Root>
        <Viewport.Padding edge="block-start" />
        <List.Root listStyle="sidebar">
          <List.Section>
            <List.Group>
              <List.Item selected>
                <List.Leading>
                  <List.Image variant="symbol">
                    <Symbol icon={sfSquare} />
                  </List.Image>
                </List.Leading>
                <List.Content>
                  <List.Title>Global</List.Title>
                </List.Content>
                <List.Trailing>
                  <List.DrillIn />
                </List.Trailing>
              </List.Item>
              <List.Item>
                <List.Leading>
                  <List.Image variant="symbol">
                    <Symbol icon={sfSquare} />
                  </List.Image>
                </List.Leading>
                <List.Content>
                  <List.Title>Map</List.Title>
                </List.Content>
                <List.Trailing>
                  <List.DrillIn />
                </List.Trailing>
              </List.Item>
            </List.Group>
          </List.Section>
          <List.Section>
            <List.Header prominence="nested">
              <List.Title>1st Floor</List.Title>
            </List.Header>
            <List.Group>
              <List.Item>
                <List.Leading>
                  <List.Image variant="symbol">
                    <Symbol icon={sfSquare} />
                  </List.Image>
                </List.Leading>
                <List.Content>
                  <List.Title>Living Room</List.Title>
                </List.Content>
                <List.Trailing>
                  <List.DrillIn />
                </List.Trailing>
              </List.Item>
              <List.Item>
                <List.Leading>
                  <List.Image variant="symbol">
                    <Symbol icon={sfSquare} />
                  </List.Image>
                </List.Leading>
                <List.Content>
                  <List.Title>Office</List.Title>
                </List.Content>
                <List.Trailing>
                  <List.DrillIn />
                </List.Trailing>
              </List.Item>
              <List.Item>
                <List.Leading>
                  <List.Image variant="symbol">
                    <Symbol icon={sfSquare} />
                  </List.Image>
                </List.Leading>
                <List.Content>
                  <List.Title>Kitchen</List.Title>
                </List.Content>
                <List.Trailing>
                  <List.DrillIn />
                </List.Trailing>
              </List.Item>
            </List.Group>
          </List.Section>
        </List.Root>
        <Viewport.Padding edge="block-end" />
      </Page.Root>
    </Header.Root>
    <Viewport.BlockEnd>
      <Sidebar.Toolbar>
        <Button.Root
          aria-label="Settings"
          disabled={false}
          shape="circle"
          tint="var(--uikit-glass-content)"
          variant="borderless"
        >
          <Button.Icon>
            <Symbol icon={sfGearshape} />
          </Button.Icon>
        </Button.Root>
      </Sidebar.Toolbar>
    </Viewport.BlockEnd>
  </Sidebar.Root>
);

export const App: FunctionComponent = () => {
  const isCompact = useSizeClass() === 'compact';
  const inset = isStandalone() ? undefined : 'inset';

  const drawerHandle = useCreateDrawerHandle();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const content = (
    <Header.Root>
      <Viewport.BlockStart>
        <Toolbar.Root placement="block-start">
          <Toolbar.Leading>
            {isCompact ? (
              <Drawer.Trigger
                handle={drawerHandle}
                render={
                  <Toolbar.Button
                    aria-label="Sidebar"
                    shape="circle"
                  />
                }
              >
                <Button.Icon>
                  <Symbol icon={sfListBullet} />
                </Button.Icon>
              </Drawer.Trigger>
            ) : // eslint-disable-next-line prettier/prettier
                (isSidebarOpen ? null : (
              <Toolbar.Button
                aria-label="Show Contacts"
                shape="circle"
                onClick={() => setIsSidebarOpen(true)}
              >
                <Button.Icon>
                  <Symbol icon={sfInsetFilledLeadingthirdRectangle} />
                </Button.Icon>
              </Toolbar.Button>
              // eslint-disable-next-line prettier/prettier
                ))}
          </Toolbar.Leading>
          <Toolbar.Title>Hello World!</Toolbar.Title>
          <Toolbar.Trailing>
            <Toolbar.Button
              variant="glass-prominent"
              onClick={useCallback(
                () =>
                  swProxy ? swProxy.removeRegistration() : location.reload(),
                [],
              )}
            >
              <Button.Icon>
                <Symbol icon={sfRepeat} />
              </Button.Icon>
              Reload
            </Toolbar.Button>
          </Toolbar.Trailing>
        </Toolbar.Root>
      </Viewport.BlockStart>
      <Page.Root>
        <Viewport.Padding edge="block-start" />
        <Header.LargeTitle>Hello World!</Header.LargeTitle>
        <List.Root>
          <List.Section>
            <List.Group>
              <List.Item>
                <List.Content>
                  <List.Title>
                    {pkgName}@{pkgVersion}
                  </List.Title>
                </List.Content>
              </List.Item>
            </List.Group>
          </List.Section>
        </List.Root>
        <Viewport.Padding edge="block-end" />
      </Page.Root>
    </Header.Root>
  );

  return isCompact ? (
    <>
      <Drawer.Root handle={drawerHandle}>
        <Drawer.Popup
          floating
          aria-label="Sidebar"
          className={inset}
          size={300}
        >
          <Sidebar_ />
        </Drawer.Popup>
        <Drawer.SwipeArea />
      </Drawer.Root>
      {content}
    </>
  ) : (
    <Layout.Root>
      <Layout.Column
        closeOnDrag
        floating
        aria-label="Sidebar"
        className={inset}
        defaultSize={300}
        open={isSidebarOpen}
        onOpenChange={setIsSidebarOpen}
      >
        <Sidebar_ setIsSidebarOpen={setIsSidebarOpen} />
        <Layout.SwipeArea />
      </Layout.Column>
      <Layout.Column clearFloating>{content}</Layout.Column>
    </Layout.Root>
  );
};

export const Root: FunctionComponent = () => {
  useInputZoomPrevention();
  useFocusShiftPrevention();

  return (
    <>
      <Styles />
      <Settings.Provider>
        <Viewport.Provider>
          <Viewport.Content>
            <App />
          </Viewport.Content>
        </Viewport.Provider>
      </Settings.Provider>
    </>
  );
};

export const render = (): void => {
  preactRender(<Root />, document.body);
};
