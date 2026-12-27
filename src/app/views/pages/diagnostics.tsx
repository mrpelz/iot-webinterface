import { List, useSizeClass } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import {
  isLocal,
  isPrerelease,
  isProd,
  pkgName,
  pkgVersion,
  slug,
  webpackServe,
} from '../../env.js';
import {
  useIsWebSocketOnline,
  useWebSocketCount,
} from '../../hooks/use-api.js';
import { useFetchText } from '../../hooks/use-fetch.js';
import { installationId, instanceId } from '../../main.js';
import { RECONNECT_NOTIFIER } from '../../reload.js';
import { isFocused$ } from '../../state/focus.js';
import { getHierarchyRoute } from '../../state/navigation.js';
import { isScreensaverActive$ } from '../../state/screensaver.js';
import { activeRoot$, pushRoute, stacks$ } from '../../state/stacks.js';
import { theme$ } from '../../state/theme.js';
import { i18n$ } from '../../state/translation.js';
import { isVisible$ } from '../../state/visibility.js';
import { pushSubscribeResult$ } from '../../sw.js';
import { flags$ } from '../../util/flags.js';
import { baseUrl, getPath } from '../../util/path.js';
import {
  isiDevice,
  isiPad,
  isiPhone,
  isPWA,
  isSafari,
} from '../../util/useragent.js';
import { DetailItem } from '../items.js';
import { Translation } from '../translation.js';

const ValuesSection: FunctionComponent<{
  title: string;
  values: Record<string, unknown>;
}> = ({ title, values }) => (
  <List.Section>
    <List.Header prominence="nested">
      <List.Title>
        <Translation
          capitalize
          i18nKey={title}
        />
      </List.Title>
    </List.Header>
    <List.Group>
      {Object.entries(values).map(([key, value]) => (
        <DetailItem
          key={key}
          technicalKey={key}
        >
          {typeof value === 'string' ? value : JSON.stringify(value)}
        </DetailItem>
      ))}
    </List.Group>
  </List.Section>
);

const HierarchySection: FunctionComponent = () => (
  <List.Section>
    <List.Group>
      <List.Item>
        <List.Content>
          <List.Title
            render={
              <button
                type="button"
                onClick={() => pushRoute(getHierarchyRoute())}
              />
            }
          >
            <Translation
              capitalize
              i18nKey="hierarchy"
            />
          </List.Title>
        </List.Content>
        <List.Trailing>
          <List.DrillIn />
        </List.Trailing>
      </List.Item>
    </List.Group>
  </List.Section>
);

const ApiSection: FunctionComponent = () => {
  const apiBaseUrl = flags$.apiBaseUrl.value ?? baseUrl.href;
  const isOnline = useIsWebSocketOnline().value;
  const clients = useWebSocketCount().value;

  return (
    <ValuesSection
      title="api"
      values={{
        streamClients: isOnline ? clients : 0,
        streamConnected: isOnline,
        upstream: useFetchText(
          new URL('/__proxy-api-hostname', apiBaseUrl).href,
        ),
        version: useFetchText(new URL('/api/version', apiBaseUrl).href),
      }}
    />
  );
};

const PushSection: FunctionComponent = () => {
  const { applicationServerKey, pushSubscription, success, topics } =
    pushSubscribeResult$.value ?? {};

  return (
    <ValuesSection
      title="webPush"
      values={{
        applicationServerKey,
        endpoint: pushSubscription?.endpoint,
        expirationTime: pushSubscription?.expirationTime,
        keys: pushSubscription?.keys,
        success,
        topics,
      }}
    />
  );
};

const LocaleSection: FunctionComponent = () => {
  const { country, language, locale, translationLanguage, translationLocale } =
    i18n$.value;

  return (
    <ValuesSection
      title="language"
      values={{
        country,
        language,
        locale,
        translationLanguage,
        translationLocale,
      }}
    />
  );
};

export const Diagnostics: FunctionComponent = () => (
  <List.Root>
    <HierarchySection />
    <ValuesSection
      title="app"
      values={{
        baseUrl: baseUrl.href,
        installationId: installationId.value,
        instanceId,
        name: `@${pkgName}`,
        version: pkgVersion,
      }}
    />
    <ApiSection />
    <PushSection />
    <ValuesSection
      title="build"
      values={{
        isLocal,
        isPrerelease,
        isProd,
        slug,
        webpackHash: sessionStorage.getItem(RECONNECT_NOTIFIER),
        webpackServe,
      }}
    />
    <ValuesSection
      title="browser"
      values={{
        isPWA,
        isSafari,
        isiDevice,
        isiPad,
        isiPhone,
        userAgent: navigator.userAgent,
      }}
    />
    <ValuesSection
      title="display"
      values={{
        isFocused: isFocused$.value,
        isScreensaverActive: isScreensaverActive$.value,
        isVisible: isVisible$.value,
        sizeClass: useSizeClass(),
        theme: theme$.value,
      }}
    />
    <ValuesSection
      title="stacks"
      values={{
        active: activeRoot$.value,
        open: stacks$.value.map((stack) => getPath([...stack])).join('\n'),
      }}
    />
    <ValuesSection
      title="flags"
      values={Object.fromEntries(
        Object.entries(flags$).map(([key, flag$]) => [key, flag$.value]),
      )}
    />
    <LocaleSection />
  </List.Root>
);
