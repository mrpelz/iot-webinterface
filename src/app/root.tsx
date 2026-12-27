import './root.css';
import './hooks/use-api.js';
import './state/focus.js';
import './state/menu.js';
import './state/navigation.js';
import './state/screensaver.js';
import './state/stacks.js';
import './state/visibility.js';

import {
  Settings,
  Styles,
  useFocusShiftPrevention,
  useInputZoomPrevention,
  Viewport,
} from '@mrpelz/uikit-ish';
import { FunctionComponent, render as preactRender } from 'preact';

import { theme$ } from './state/theme.js';
import { i18n$ } from './state/translation.js';
import { Screensaver } from './views/screensaver.js';
import { App } from './views/shell/app.js';

export const Root: FunctionComponent = () => {
  useInputZoomPrevention();
  useFocusShiftPrevention();

  const theme = theme$.value;
  const { translationLanguage, translationLocale } = i18n$.value;

  return (
    <>
      <Styles colorScheme={theme} />
      <Settings.Provider
        colorScheme={theme}
        languages={[translationLanguage]}
        locale={translationLocale ?? undefined}
      >
        <Viewport.Provider minSafeArea={{ top: 8 }}>
          <Viewport.Content>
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
};
