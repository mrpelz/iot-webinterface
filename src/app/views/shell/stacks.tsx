import './stacks.css';

import { Navigation } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useMemo } from 'preact/hooks';

import { useMatch } from '../../hooks/use-api.js';
import { RouteContext } from '../../hooks/use-route.js';
import { getHierarchyPath, isPage } from '../../state/navigation.js';
import { activeRoot$, popRoute, stacks$ } from '../../state/stacks.js';
import { getObjectName } from '../../state/title.js';
import { getTranslation } from '../../state/translation.js';
import { getBackground } from '../../util/background.js';
import { getPath } from '../../util/path.js';
import { Details } from '../details/main.js';
import { Devices } from '../pages/devices.js';
import { Diagnostics } from '../pages/diagnostics.js';
import { FloorPlan } from '../pages/floor-plan.js';
import { Hierarchy } from '../pages/hierarchy.js';
import { Log } from '../pages/log.js';
import { Test } from '../pages/navigation-test.js';
import { Quote } from '../pages/quote.js';
import { Global, Room } from '../pages/room.js';
import { Settings } from '../pages/settings.js';
import { Translation } from '../translation.js';
import { Screen } from './screen.js';

const Page: FunctionComponent<{ page: string }> = ({ page }) => {
  switch (page) {
    case 'devices': {
      return <Devices />;
    }
    case 'diagnostics': {
      return <Diagnostics />;
    }
    case 'global': {
      return <Global />;
    }
    case 'log': {
      return <Log path="/api/log" />;
    }
    case 'logicReasoning': {
      return <Log path="/api/logic-reasoning" />;
    }
    case 'map': {
      return <FloorPlan />;
    }
    case 'settings': {
      return <Settings />;
    }
    case 'test': {
      return <Test />;
    }
    default: {
      return <Room name={page} />;
    }
  }
};

// a route is either a page, a place in the hierarchy or the `$id` of an object
const Route: FunctionComponent<{ route: string }> = ({ route }) => {
  const [object] = useMatch({ $id: route }, undefined);
  const hierarchyPath = getHierarchyPath(route);

  if (hierarchyPath) {
    return (
      <Screen
        title={
          <Translation
            capitalize
            i18nKey="hierarchy"
          />
        }
      >
        <Hierarchy path={hierarchyPath} />
      </Screen>
    );
  }

  if (object) {
    return (
      <Screen title={getObjectName(object)}>
        <Details object={object} />
      </Screen>
    );
  }

  const isKnownPage = isPage(route);

  // rooms are only known once the hierarchy is loaded, but have a name before
  if (!isKnownPage && !getTranslation(route).value) {
    return <Screen title={null} />;
  }

  return (
    <Screen
      overscroll={route === 'global' ? <Quote /> : undefined}
      picture={isKnownPage ? getBackground(route) : undefined}
      title={
        <Translation
          capitalize
          i18nKey={route}
        />
      }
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

export const Stacks: FunctionComponent = () => (
  <>
    {stacks$.value.map((stack) => {
      const [root] = stack;

      return (
        <Navigation.Root
          key={root}
          className="stack"
          inert={root !== activeRoot$.value}
          onBack={popRoute}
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
        </Navigation.Root>
      );
    })}
  </>
);
