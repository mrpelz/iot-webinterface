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

import { sfRepeat } from '@bradleyhodges/sfsymbols/sfRepeat';
import {
  Button,
  Header,
  List,
  Page,
  Settings,
  Styles,
  Symbol,
  Toolbar,
  Viewport,
} from '@mrpelz/uikit-ish';
import { FunctionComponent, render as preactRender } from 'preact';
import { useCallback } from 'preact/hooks';

import { pkgName, pkgVersion } from './env.js';
import { swProxy } from './sw.js';

// import { App } from './views/app.js';

export const Root: FunctionComponent = () => (
  <>
    <Styles />
    <Settings.Provider>
      <Viewport.Provider>
        <Viewport.Content>
          <Header.Root>
            <Viewport.BlockStart>
              <Toolbar.Root placement="block-start">
                <Toolbar.Title>Hello World!</Toolbar.Title>
                <Toolbar.Trailing>
                  <Toolbar.Button
                    variant="glass-prominent"
                    onClick={useCallback(
                      () => (swProxy ? swProxy.reload() : location.reload()),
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
        </Viewport.Content>
      </Viewport.Provider>
    </Settings.Provider>
  </>
);

export const render = (): void => {
  preactRender(<Root />, document.body);
};
