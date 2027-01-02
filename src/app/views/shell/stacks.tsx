import './stacks.css';

import { Navigation, NavigationBackEventDetails } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useMemo } from 'preact/hooks';

import { RouteContext } from '../../hooks/use-route.js';
import { isTextKey } from '../../i18n/main.js';
import { api } from '../../main.js';
import { mountedStacks$ } from '../../state/mounted-stacks.js';
import {
  getDevicesRoom,
  getDiagnosticsPage,
  getHierarchyPath,
  getLog,
  getSettingsPage,
  isPage,
} from '../../state/navigation.js';
import { activeRoot$, popRoute } from '../../state/stacks.js';
import { getName, t } from '../../state/translation.js';
import { getBackground } from '../../util/background.js';
import { getPath } from '../../util/path.js';
import { Details } from '../details/main.js';
import { ObjectName } from '../key.js';
import { Devices } from '../pages/devices.js';
import { Diagnostics } from '../pages/diagnostics.js';
import { FloorPlan } from '../pages/floor-plan.js';
import { Hierarchy } from '../pages/hierarchy.js';
import { Log } from '../pages/log.js';
import { HomeMap } from '../pages/map.js';
import { MapIsland } from '../pages/map-island.js';
import { Test } from '../pages/navigation-test.js';
import { Quote } from '../pages/quote.js';
import { Global, Room } from '../pages/room.js';
import { Settings } from '../pages/settings.js';
import { SettingsPage } from '../pages/settings-pages.js';
import { StreamDiagnostics } from '../pages/stream-diagnostics.js';
import { Surveillance } from '../pages/surveillance.js';
import { Screen } from './screen.js';

const LOG_PATHS = {
  log: '/api/log',
  logicReasoning: '/api/logic-reasoning',
} as const;

const Page: FunctionComponent<{ page: string }> = ({ page }) => {
  switch (page) {
    case 'devices': {
      return <Devices />;
    }
    case 'diagnostics': {
      return <Diagnostics />;
    }
    case 'floorPlan': {
      return <FloorPlan />;
    }
    case 'global': {
      return <Global />;
    }
    case 'map': {
      return <HomeMap />;
    }
    case 'settings': {
      return <Settings />;
    }
    case 'surveillance': {
      return <Surveillance />;
    }
    default: {
      return <Room name={page} />;
    }
  }
};

// a route is either a page, a place in the hierarchy, a log with a source, the
// devices of a room, a part of the settings or of the diagnostics, or the `$id` of an object
const Route: FunctionComponent<{ route: string }> = ({ route }) => {
  const object = api.findObject(route);
  const hierarchyPath = getHierarchyPath(route);
  const log = getLog(route);
  const devicesRoom = getDevicesRoom(route);
  const diagnosticsPage = getDiagnosticsPage(route);
  const settingsPage = getSettingsPage(route);

  if (log) {
    return (
      <Screen title={t(($) => $[log.page])}>
        <Log
          path={LOG_PATHS[log.page]}
          rawSource={log.page === 'log'}
          source={log.source}
        />
      </Screen>
    );
  }

  if (devicesRoom) {
    return (
      <Screen title={t(($) => $.devices)}>
        <Devices room={devicesRoom} />
      </Screen>
    );
  }

  if (settingsPage) {
    return (
      <Screen title={t(($) => $[settingsPage])}>
        <SettingsPage page={settingsPage} />
      </Screen>
    );
  }

  if (diagnosticsPage) {
    return (
      <Screen title={t(($) => $[diagnosticsPage])}>
        {diagnosticsPage === 'test' ? <Test /> : <StreamDiagnostics />}
      </Screen>
    );
  }

  if (hierarchyPath) {
    return (
      <Screen title={t(($) => $.hierarchy)}>
        <Hierarchy path={hierarchyPath} />
      </Screen>
    );
  }

  if (object) {
    return (
      <Screen title={<ObjectName object={object} />}>
        <Details object={object} />
      </Screen>
    );
  }

  const isKnownPage = isPage(route);

  // rooms are only known once the hierarchy is loaded, but have a name before
  if (!isKnownPage && !isTextKey(route)) {
    return <Screen title={null} />;
  }

  return (
    <Screen
      bottom={route === 'map' ? <MapIsland /> : undefined}
      isFilling={route === 'map'}
      overscroll={route === 'global' ? <Quote /> : undefined}
      picture={isKnownPage ? getBackground(route) : undefined}
      title={getName(route)}
    >
      <Page page={route} />
    </Screen>
  );
};

const RouteProvider: FunctionComponent<{
  index: number;
  root: string;
  route: string;
}> = ({ children, index, root, route }) => (
  <RouteContext.Provider
    value={useMemo(() => ({ index, root, route }), [index, root, route])}
  >
    {children}
  </RouteContext.Provider>
);

// The page below is rendered again first, as in `pushRoute`. Swiped back, it's
// already shown.
const goBack = ({ reason }: NavigationBackEventDetails) => {
  if (reason === 'swipe') popRoute();
  else requestAnimationFrame(popRoute);
};

/**
 * The stacks which are mounted, only the active one is shown. Where a swipe goes
 * back: at the edge of the page, and at that of the screen if the sidebar is in
 * between.
 */
export const Stacks: FunctionComponent = () => (
  <>
    {mountedStacks$.value.map((stack) => {
      const [root] = stack;

      return (
        <Navigation.Root
          key={root}
          className="stack"
          inert={root !== activeRoot$.value}
          onBack={goBack}
        >
          <Navigation.Stack>
            {stack.map((route, index) => (
              <RouteProvider
                key={getPath(stack.slice(0, index + 1))}
                index={index}
                root={root}
                route={route}
              >
                <Route route={route} />
              </RouteProvider>
            ))}
          </Navigation.Stack>
          <Navigation.SwipeArea />
          {root === activeRoot$.value ? (
            <Navigation.SwipeArea edge="screen" />
          ) : null}
        </Navigation.Root>
      );
    })}
  </>
);
