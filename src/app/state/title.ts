import { Level } from '@iot/iot-monolith/tree';
import { computed, effect } from '@preact/signals';

import { AnyObject, getId, LevelObject, serialized } from '../api.js';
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
const getObjectPath = (object: AnyObject): PropertyKey[] =>
  serialized(object as LevelObject[Level.PROPERTY]).$path ??
  api.findPath(getId(object)) ??
  [];

// where the devices of a room are, by their name
const DEVICES = 'devices';

/**
 * Whether an object only has a technical name: devices, and what they can do as
 * long as no room uses it.
 */
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
export const isTechnical = (object: AnyObject): boolean =>
  getObjectPath(object).includes(DEVICES);

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
export const getObjectName = (object: AnyObject): string => {
  const path = getObjectPath(object).map(String);

  // `[…, device name, 'device']`
  if ('level' in object && object.level === Level.DEVICE) {
    return String(path.at(-2));
  }

  // e.g. `deskLeds.ledR`, nothing to be translated
  if (path.includes(DEVICES)) {
    return path.slice(path.indexOf(DEVICES) + 1).join('.');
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
