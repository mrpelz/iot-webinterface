import './root.css';
import './hooks/use-api.js';
import './state/focus.js';
import './state/global-streams.js';
import './state/menu.js';
import './state/navigation.js';
import './state/screensaver.js';
import './state/stacks.js';

import {
  refreshSettings,
  Settings,
  Styles,
  useFocusShiftPrevention,
  useInputZoomPrevention,
  Viewport,
} from '@mrpelz/uikit-ish';
import { FunctionComponent, render as preactRender } from 'preact';
import { useEffect } from 'preact/hooks';

import { settings$ } from './state/settings.js';
import { theme$ } from './state/theme.js';
import { isVisible$ } from './state/visibility.js';
import { whenIdle } from './util/idle.js';
import { preloadMap } from './views/pages/map-scene.js';
import { Screensaver } from './views/screensaver.js';
import { App } from './views/shell/app.js';

export const Root: FunctionComponent = () => {
  useInputZoomPrevention();
  useFocusShiftPrevention();

  const theme = theme$.value;
  const isVisible = isVisible$.value;

  // the text size may have been changed meanwhile, the system doesn't tell
  useEffect(() => {
    if (isVisible) refreshSettings();
  }, [isVisible]);

  return (
    <>
      <Styles colorScheme={theme} />
      <Settings.Provider {...settings$.value}>
        <Viewport.Provider minSafeArea={{ top: 8 }}>
          <Viewport.Content className="content">
            <App />
          </Viewport.Content>
        </Viewport.Provider>
        <Screensaver />
      </Settings.Provider>
    </>
  );
};

export const render = (): void => {
  preactRender(<Root />, document.body);
  whenIdle(preloadMap);
};
