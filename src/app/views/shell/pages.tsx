import { excludePattern } from '@iot/iot-monolith/tree';
import { Navigation } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { useMatch } from '../../hooks/use-api.js';
import { getBackground } from '../../state/background.js';
import { goUp, segments$ } from '../../state/path.js';
import { getObjectName } from '../../state/title.js';
import { getPath } from '../../util/path.js';
import { Details } from '../details/main.js';
import { Devices } from '../pages/devices.js';
import { Test } from '../pages/navigation-test.js';
import { Placeholder } from '../pages/placeholder.js';
import { Settings } from '../pages/settings.js';
import { Translation } from '../translation.js';
import { Screen } from './screen.js';

const TEST_PAGE = 'test';

const PageContent: FunctionComponent<{ page: string }> = ({ page }) => {
  switch (page) {
    case 'devices': {
      return <Devices />;
    }
    case 'settings': {
      return <Settings />;
    }
    case TEST_PAGE: {
      return <Test />;
    }
    default: {
      return <Placeholder />;
    }
  }
};

const PageScreen: FunctionComponent<{ page: string }> = ({ page }) => (
  <Screen
    picture={getBackground(page)}
    title={
      <Translation
        capitalize
        i18nKey={page}
      />
    }
  >
    <PageContent page={page} />
  </Screen>
);

const DetailScreen: FunctionComponent<{ id: string }> = ({ id }) => {
  const [object] = useMatch({ $id: id }, excludePattern);

  return (
    <Screen
      isSubPage
      title={object ? getObjectName(object) : null}
    >
      {object ? <Details object={object} /> : null}
    </Screen>
  );
};

export const Pages: FunctionComponent = () => (
  <Navigation.Root onBack={goUp}>
    <Navigation.Stack>
      {segments$.value.map((segment, index, segments) => {
        const key = getPath(segments.slice(0, index + 1));

        if (index === 0) {
          return (
            <PageScreen
              key={key}
              page={segment}
            />
          );
        }

        if (segments[0] === TEST_PAGE) {
          return (
            <Screen
              key={key}
              isSubPage
              title={segment}
            >
              <Test />
            </Screen>
          );
        }

        return (
          <DetailScreen
            key={key}
            id={segment}
          />
        );
      })}
    </Navigation.Stack>
    <Navigation.SwipeArea />
  </Navigation.Root>
);
