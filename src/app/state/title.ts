import { Level } from '@iot/iot-monolith/tree';
import { computed, effect } from '@preact/signals';

import { getId } from '../api.js';
import { api } from '../main.js';
import { isPWA } from '../util/useragent.js';
import {
  building$,
  getDevicesRoom,
  getDiagnosticsPage,
  getHierarchyPath,
  getLog,
  getSettingsPage,
  isPage,
  root$,
  shortenedPath,
} from './navigation.js';
import { activeStack$ } from './stacks.js';
import { getName, t } from './translation.js';

const appName = (
  document.querySelector(
    'meta[name="apple-mobile-web-app-title"]',
  ) as HTMLMetaElement
)?.content;

const getObjectPath = (object: { $path?: PropertyKey[] }): PropertyKey[] =>
  object.$path ?? api.findPath(getId(object)) ?? [];

// where the devices of a room are, by their name
const DEVICES = 'devices';

// parts of a room are found by their own name
const SUBAREAS = 'subareas';

// what it knows is called as people would, not by where it comes from
const TRACKER = 'floorplanTracker';

/**
 * Whether an object only has a technical name: devices, and what they can do as
 * long as no room uses it.
 */
export const isTechnical = (object: object): boolean =>
  getObjectPath(object).includes(DEVICES);

const getFullName = (object: object): string => {
  const path = getObjectPath(object).map(String);

  // it's that of the hallway, but there is only one which leads outside
  const { entryDoor } = building$.value ?? {};
  if (entryDoor && getId(object) === getId(entryDoor)) {
    return getName('entryDoor');
  }

  // `[…, device name, 'device']`
  if ('level' in object && object.level === Level.DEVICE) {
    return String(path.at(-2));
  }

  // e.g. `[…, 'floorplanTracker', 'people', person]`
  if (path.includes(TRACKER)) return getName(String(path.at(-1)));

  // e.g. `deskLeds.ledR`, nothing to be translated
  if (path.includes(DEVICES)) {
    return path
      .slice(path.indexOf(DEVICES) + 1)
      .filter((segment) => segment !== 'device')
      .join('.');
  }

  return (shortenedPath(path).value ?? [])
    .filter((segment) => segment !== SUBAREAS)
    .map((segment) => getName(String(segment)))
    .join(' ');
};

/**
 * What an object is called. On the page of another one, that one's name isn't
 * repeated: the “Ceiling Light Off Timer” of “Ceiling Light” is an “Off Timer”.
 */
export const getObjectName = (object: object, page?: object): string => {
  const name = getFullName(object);
  if (!page) return name;

  const pageName = getFullName(page);

  // keys have a dot between their parts
  return [`${pageName} `, `${pageName}.`].some((prefix) =>
    name.startsWith(prefix),
  )
    ? name.slice(pageName.length + 1)
    : name;
};

export const title$ = computed(() => {
  const route = activeStack$.value?.at(-1);
  if (!route) return undefined;

  if (isPage(route)) {
    return getName(route);
  }

  const log = getLog(route);
  if (log) return t(($) => $[log.page]);

  if (getDevicesRoom(route)) return t(($) => $.devices);

  const settingsPage = getSettingsPage(route);
  if (settingsPage) return t(($) => $[settingsPage]);

  const diagnosticsPage = getDiagnosticsPage(route);
  if (diagnosticsPage) return t(($) => $[diagnosticsPage]);

  if (getHierarchyPath(route)) {
    return t(($) => $.hierarchy);
  }

  const object = root$.value && api.findObject(route);

  return object ? getObjectName(object) : undefined;
});

effect(() => {
  document.title = isPWA
    ? (title$.value ?? '')
    : [title$.value, appName].filter(Boolean).join(' | ');
});
