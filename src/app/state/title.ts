import { excludePattern, Level } from '@iot/iot-monolith/tree';
import { computed, effect } from '@preact/signals';

import { AnyObject, LevelObject, serialized } from '../api.js';
import { api } from '../main.js';
import { isPWA } from '../util/useragent.js';
import { room$, root$, shortenedPath, staticPage$ } from './navigation.js';
import { subPath$ } from './path.js';
import { getCapitalization, getTranslationFallback } from './translation.js';

const appName = (
  document.querySelector(
    'meta[name="apple-mobile-web-app-title"]',
  ) as HTMLMetaElement
)?.content;

const staticPageName$ = getCapitalization(getTranslationFallback(staticPage$));
const roomName$ = getCapitalization(
  getTranslationFallback(computed(() => room$.value?.$)),
);

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
export const getObjectName = (object: AnyObject): string => {
  const { $path = [] } = serialized(object as LevelObject[Level.PROPERTY]);

  // `[…, device name, 'device']`, the names of devices are not translated
  if ('level' in object && object.level === Level.DEVICE) {
    return String($path.at(-2));
  }

  const name = shortenedPath($path).value?.join(' ') ?? String($path.at(-1));

  return getCapitalization(getTranslationFallback(name)).value ?? name;
};

const objectName$ = computed(() => {
  const [depth, $id] = subPath$.value;
  if (depth <= 1 || !root$.value) return undefined;

  const [object] = api.match({ $id }, excludePattern);
  if (!object) return undefined;

  return getObjectName(object);
});

export const title$ = computed(() => {
  if (objectName$.value) return objectName$.value;
  if (staticPage$.value) return staticPageName$.value;

  return roomName$.value;
});

effect(() => {
  document.title = isPWA
    ? (title$.value ?? '')
    : [title$.value, appName].filter(Boolean).join(' | ');
});
