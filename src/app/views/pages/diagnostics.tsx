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
import { TextKey } from '../../i18n/main.js';
import { installationId, instanceId } from '../../main.js';
import { RECONNECT_NOTIFIER } from '../../reload.js';
import { isFocused$ } from '../../state/focus.js';
import { mountedStacks$ } from '../../state/mounted-stacks.js';
import {
  getDiagnosticsRoute,
  getHierarchyRoute,
} from '../../state/navigation.js';
import { isScreensaverActive$ } from '../../state/screensaver.js';
import { activeRoot$, Stack, stacks$ } from '../../state/stacks.js';
import { theme$ } from '../../state/theme.js';
import { country$, language$, locale$, t } from '../../state/translation.js';
import { isVisible$ } from '../../state/visibility.js';
import { pushSubscribeResult$, swProxy } from '../../sw.js';
import { flags$ } from '../../util/flags.js';
import { baseUrl, getPath } from '../../util/path.js';
import {
  isiDevice,
  isiPad,
  isiPhone,
  isPWA,
  isSafari,
} from '../../util/useragent.js';
import { ButtonItem, DetailItem, LinkItem } from '../items.js';

const ValuesSection: FunctionComponent<{
  title: TextKey;
  values: Record<string, unknown>;
}> = ({ title, values }) => (
  <List.Section>
    <List.Header prominence="nested">
      <List.Title>{t(($) => $[title])}</List.Title>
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

const PagesSection: FunctionComponent = () => (
  <List.Section>
    <List.Group>
      <LinkItem
        i18nKey="hierarchy"
        route={getHierarchyRoute()}
      />
      <LinkItem
        i18nKey="streams"
        route={getDiagnosticsRoute('streams')}
      />
      <LinkItem
        i18nKey="test"
        route={getDiagnosticsRoute('test')}
      />
    </List.Group>
  </List.Section>
);

const NotificationSection: FunctionComponent = () => (
  <List.Section>
    <List.Group>
      <ButtonItem
        onClick={() =>
          swProxy?.showNotification('test', { requireInteraction: true })
        }
      >
        test notification
      </ButtonItem>
      <ButtonItem onClick={() => swProxy?.clearNotifications()}>
        remove notifications
      </ButtonItem>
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

const LocaleSection: FunctionComponent = () => (
  <ValuesSection
    title="language"
    values={{
      browserLanguage: navigator.language,
      country: country$.value,
      language: language$.value,
      locale: locale$.value,
    }}
  />
);

const getPaths = (stacks: readonly Stack[]) =>
  stacks.map((stack) => getPath([...stack])).join('\n');

export const Diagnostics: FunctionComponent = () => (
  <List.Root>
    <PagesSection />
    <NotificationSection />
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
        mounted: getPaths(mountedStacks$.value),
        remembered: getPaths(stacks$.value),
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
