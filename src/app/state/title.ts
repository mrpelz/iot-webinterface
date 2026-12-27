import { Level } from '@iot/iot-monolith/tree';
import { computed, effect } from '@preact/signals';

import { AnyObject, LevelObject, serialized } from '../api.js';
import { api } from '../main.js';
import { isPWA } from '../util/useragent.js';
import {
  getHierarchyPath,
  isPage,
  root$,
  shortenedPath,
} from './navigation.js';
import { activeStack$ } from './stacks.js';
import { getCapitalization, getTranslationFallback } from './translation.js';

const appName = (
  document.querySelector(
    'meta[name="apple-mobile-web-app-title"]',
  ) as HTMLMetaElement
)?.content;

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
export const getObjectName = (object: AnyObject): string => {
  const { $path = [] } = serialized(object as LevelObject[Level.PROPERTY]);

  // `[…, device name, 'device']`, the names of devices are not translated
  if ('level' in object && object.level === Level.DEVICE) {
    return String($path.at(-2));
  }

  // what a device can do, but isn't used by a room, is named after the device
  const name =
    shortenedPath($path)
      .value?.filter((segment) => segment !== 'devices')
      .join(' ') ?? String($path.at(-1));

  return getCapitalization(getTranslationFallback(name)).value ?? name;
};

export const title$ = computed(() => {
  const route = activeStack$.value?.at(-1);
  if (!route) return undefined;

  if (isPage(route)) {
    return getCapitalization(getTranslationFallback(route)).value;
  }

  if (getHierarchyPath(route)) {
    return getCapitalization(getTranslationFallback('hierarchy')).value;
  }

  const [object] = root$.value ? api.match({ $id: route }, undefined) : [];

  return object ? getObjectName(object) : undefined;
});

effect(() => {
  document.title = isPWA
    ? (title$.value ?? '')
    : [title$.value, appName].filter(Boolean).join(' | ');
});
