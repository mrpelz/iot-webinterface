import { Level } from '@iot/iot-monolith/tree';
import { computed, effect } from '@preact/signals';

import { getId } from '../api.js';
import { api } from '../main.js';
import { isPWA } from '../util/useragent.js';
import {
  getHierarchyPath,
  getLog,
  isPage,
  root$,
  shortenedPath,
} from './navigation.js';
import { activeStack$ } from './stacks.js';
import {
  getCapitalization,
  getLabel,
  getTranslationFallback,
} from './translation.js';

const appName = (
  document.querySelector(
    'meta[name="apple-mobile-web-app-title"]',
  ) as HTMLMetaElement
)?.content;

const getObjectPath = (object: { $path?: PropertyKey[] }): PropertyKey[] =>
  object.$path ?? api.findPath(getId(object)) ?? [];

// where the devices of a room are, by their name
const DEVICES = 'devices';

/**
 * Whether an object only has a technical name: devices, and what they can do as
 * long as no room uses it.
 */
export const isTechnical = (object: object): boolean =>
  getObjectPath(object).includes(DEVICES);

export const getObjectName = (object: object): string => {
  const path = getObjectPath(object).map(String);

  // `[…, device name, 'device']`
  if ('level' in object && object.level === Level.DEVICE) {
    return String(path.at(-2));
  }

  // e.g. `deskLeds.ledR`, nothing to be translated
  if (path.includes(DEVICES)) {
    return path
      .slice(path.indexOf(DEVICES) + 1)
      .filter((segment) => segment !== 'device')
      .join('.');
  }

  const name = shortenedPath(path).value?.join(' ') ?? '';

  return getCapitalization(getTranslationFallback(name)).value ?? name;
};

export const title$ = computed(() => {
  const route = activeStack$.value?.at(-1);
  if (!route) return undefined;

  if (isPage(route)) {
    return getCapitalization(getTranslationFallback(route)).value;
  }

  const log = getLog(route);
  if (log) return getLabel(log.page);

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
