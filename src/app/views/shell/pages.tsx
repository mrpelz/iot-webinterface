import { Navigation } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { getBackground } from '../../state/background.js';
import { goUp, segments$ } from '../../state/path.js';
import { getPath } from '../../util/path.js';
import { Test } from '../pages/navigation-test.js';
import { Placeholder } from '../pages/placeholder.js';
import { Settings } from '../pages/settings.js';
import { Translation } from '../translation.js';
import { Screen } from './screen.js';

const PageContent: FunctionComponent<{ page: string }> = ({ page }) => {
  switch (page) {
    case 'settings': {
      return <Settings />;
    }
    case 'test': {
      return <Test />;
    }
    default: {
      return <Placeholder />;
    }
  }
};

const PageScreen: FunctionComponent<{ segments: string[] }> = ({
  segments,
}) => {
  const [page = '', ...subPages] = segments;
  const subPage = subPages.at(-1);

  if (subPage) {
    return (
      <Screen
        isSubPage
        title={subPage}
      >
        <PageContent page={page} />
      </Screen>
    );
  }

  return (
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
};

export const Pages: FunctionComponent = () => (
  <Navigation.Root onBack={goUp}>
    <Navigation.Stack>
      {segments$.value.map((_, index, segments) => {
        const pageSegments = segments.slice(0, index + 1);

        return (
          <PageScreen
            key={getPath(pageSegments)}
            segments={pageSegments}
          />
        );
      })}
    </Navigation.Stack>
    <Navigation.SwipeArea />
  </Navigation.Root>
);
