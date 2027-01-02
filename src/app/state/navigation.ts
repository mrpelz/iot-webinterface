import {
  excludePattern,
  Level,
  levelObjectMatch,
} from '@iot/iot-monolith/tree';
import { computed, effect } from '@preact/signals';

import { LevelObject, serialized } from '../api.js';
import { api } from '../main.js';
import { flags$ } from '../util/flags.js';
import {
  callbackSignal,
  persistedSignal,
  promisedSignal,
  TSignal,
} from '../util/signal.js';
import { activeRoot$, closeStacks, openStack } from './stacks.js';
import { isVisible$ } from './visibility.js';

/**
 * ROOT
 */

export const root$ = promisedSignal(api.isInit.then(() => api.hierarchy));

/**
 * HOMES
 */

export const homes$ = computed(() => {
  const root = root$.value;
  if (!root) return undefined;

  return api.match(
    levelObjectMatch[Level.HOME],
    excludePattern,
    root,
  ) as LevelObject[Level.HOME][];
});

export type HomeName = Exclude<TSignal<typeof homes$>, undefined>[number]['$'];

const isHomeName = (input?: string): input is HomeName => {
  if (!input) return false;

  const homes_ = homes$.value;
  if (!homes_) return false;

  for (const { $ } of homes_) {
    if (input !== $) continue;
    break;
  }

  return true;
};

const setHomeName$ = persistedSignal<HomeName>('home$');

export const setHomeName = (input?: string): void => {
  if (!isHomeName(input)) return;

  setHomeName$.value = input;
};

effect(() => {
  const homes = homes$.value;
  if (!homes || setHomeName$.peek()) return;

  setHomeName(homes.at(0)?.$);
});

export const homeName$ = computed(() => {
  const home = setHomeName$.value;
  if (!isHomeName(home)) return undefined;

  return home;
});

export const home$ = computed(() => {
  const homes = homes$.value;
  if (!homes) return undefined;

  const $ = homeName$.value;
  if (!$) return undefined;

  for (const home of homes) {
    if ($ === home.$) return home;
  }

  return undefined;
});

/**
 * BUILDINGS
 */

export const buildings$ = computed(() => {
  const home = home$.value;
  if (!home) return undefined;

  return api.match(
    levelObjectMatch[Level.BUILDING],
    excludePattern,
    home,
  ) as LevelObject[Level.BUILDING][];
});

export type BuildingName = Exclude<
  TSignal<typeof buildings$>,
  undefined
>[number]['$'];

const isBuildingName = (input?: string): input is BuildingName => {
  if (!input) return false;

  const homes = homes$.value;
  if (!homes) return false;

  for (const { $ } of homes) {
    if (input !== $) continue;
    break;
  }

  return true;
};

const setBuildingName$ = persistedSignal<BuildingName>('building$');
export const setBuildingName = (input?: string): void => {
  if (!isBuildingName(input)) return;

  setBuildingName$.value = input;
};

effect(() => {
  const buildings = buildings$.value;
  if (!buildings || setBuildingName$.peek()) return;

  setBuildingName(buildings.at(0)?.$);
});

export const buildingName$ = computed(() => {
  const building = setBuildingName$.value;
  if (!isBuildingName(building)) return undefined;

  return building;
});

export const building$ = computed(() => {
  const buildings = buildings$.value;
  if (!buildings) return undefined;

  const $ = buildingName$.value;
  if (!$) return undefined;

  for (const building of buildings) {
    if ($ === building.$) return building;
  }

  return undefined;
});

/**
 * FLOORS
 */

export const floors$ = computed(() => {
  const building = building$.value;
  if (!building) return undefined;

  return api.match(
    levelObjectMatch[Level.FLOOR],
    excludePattern,
    building,
  ) as LevelObject[Level.FLOOR][];
});

export type FloorName = Exclude<
  TSignal<typeof floors$>,
  undefined
>[number]['$'];

/**
 * ROOMS / STATIC PAGES
 */

export const rooms$ = computed(() => {
  const building = building$.value;
  if (!building) return undefined;

  return api.match(
    levelObjectMatch[Level.ROOM],
    excludePattern,
    building,
  ) as LevelObject[Level.ROOM][];
});

export const staticPagesTop = [
  'global',
  'map',
  'floorPlan',
  'surveillance',
] as const;

/** Those which are about the system, not about the home. */
export const staticPagesSystem = [
  'devices',
  'diagnostics',
  'logicReasoning',
  'log',
] as const;

const SETTINGS = 'settings';

export const staticPages = [
  ...staticPagesTop,
  SETTINGS,
  ...staticPagesSystem,
] as const;

export type RoomName = Exclude<TSignal<typeof rooms$>, undefined>[number]['$'];

export type StaticPage = (typeof staticPages)[number];

const START_PAGE: StaticPage = 'global';

export const isPage = (route: string): boolean =>
  staticPages.includes(route as StaticPage) ||
  Boolean(rooms$.value?.some(({ $ }) => $ === route));

/**
 * HIERARCHY
 */

const HIERARCHY = 'hierarchy';

/** The route of the whole hierarchy, opened at a place in it if given. */
export const getHierarchyRoute = (path: PropertyKey[] = []): string =>
  [HIERARCHY, ...path].join('.');

/** The place a route opens the hierarchy at, `undefined` for other routes. */
export const getHierarchyPath = (route: string): string[] | undefined => {
  const [name, ...path] = route.split('.');

  return name === HIERARCHY ? path : undefined;
};

/**
 * DEVICES
 */

const DEVICES = 'devices';

/** The route of the devices in one room, all of them have a page. */
export const getDevicesRoute = (room: string): string =>
  [DEVICES, room].join('.');

/** Which room a route lists the devices of. */
export const getDevicesRoom = (route: string): string | undefined => {
  const [name, room] = route.split('.');

  return name === DEVICES ? room : undefined;
};

/**
 * SETTINGS
 */

const settingsPages = [
  'accessibility',
  'globalStreams',
  'screensaver',
  'streamOverlays',
] as const;

export type SettingsPage = (typeof settingsPages)[number];

/** The route of those settings which have a page of their own. */
export const getSettingsRoute = (page: SettingsPage): string =>
  [SETTINGS, page].join('.');

/** Which of these pages a route opens. */
export const getSettingsPage = (route: string): SettingsPage | undefined => {
  const [name, page] = route.split('.');

  return name === SETTINGS
    ? settingsPages.find((settingsPage) => settingsPage === page)
    : undefined;
};

/**
 * DIAGNOSTICS
 */

const DIAGNOSTICS = 'diagnostics';

const diagnosticsPages = ['streams', 'test'] as const;

export type DiagnosticsPage = (typeof diagnosticsPages)[number];

/** The route of those diagnostics which have a page of their own. */
export const getDiagnosticsRoute = (page: DiagnosticsPage): string =>
  [DIAGNOSTICS, page].join('.');

/** Which of these pages a route opens. */
export const getDiagnosticsPage = (
  route: string,
): DiagnosticsPage | undefined => {
  const [name, page] = route.split('.');

  return name === DIAGNOSTICS
    ? diagnosticsPages.find((diagnosticsPage) => diagnosticsPage === page)
    : undefined;
};

/**
 * LOGS
 */

const logs = ['log', 'logicReasoning'] as const;

type LogPage = (typeof logs)[number];

/** The route of a log, with only the entries from one source. */
export const getLogRoute = (page: LogPage, source: string): string =>
  [page, source].join('.');

/** Which log a route opens, and the source if only that is to be shown. */
export const getLog = (
  route: string,
): { page: LogPage; source?: string } | undefined => {
  const [name, source] = route.split('.');
  const page = logs.find((log) => log === name);

  return page && { page, source };
};

/**
 * START
 */

const lastRoot$ = persistedSignal<string>('rootRoute$', START_PAGE);

effect(() => {
  if (activeRoot$.value) lastRoot$.value = activeRoot$.value;
});

if (!activeRoot$.peek()) {
  openStack(flags$.startPage.value ?? lastRoot$.value ?? START_PAGE);
}

// with a fixed start page, start over after being hidden or left alone
effect(() => {
  const startPage = flags$.startPage.value;
  if (isVisible$.value || !startPage) return;

  closeStacks();
  openStack(startPage);
});

/**
 * PATHS
 */

const getPaths = (places?: readonly object[]) =>
  places?.map((place) => serialized(place as LevelObject[Level.ROOM]).$path) ??
  [];

const placePaths$ = computed(() =>
  [
    getPaths(rooms$.value),
    getPaths(floors$.value),
    getPaths(buildings$.value),
    getPaths(homes$.value),
  ].flat(),
);

// the room (or floor, building …) of an object is not part of its name
export const shortenedPath = callbackSignal(
  ({ placePaths }, path?: (string | number)[]) => {
    const placePath = placePaths.find(($path) =>
      $path?.every((segment, index) => segment === path?.[index]),
    );

    return path?.slice(placePath?.length ?? 0);
  },
  {
    placePaths: placePaths$,
  },
);

/** The room an object is in, `undefined` for those of the whole home. */
export const getRoomName = (path: PropertyKey[] = []): RoomName | undefined =>
  rooms$.value?.find(({ $ }) => path.includes($))?.$;

effect(() => {
  const root = root$.value;
  const home = home$.value;
  const building = building$.value;

  // eslint-disable-next-line no-console
  console.log({
    root,
    // eslint-disable-next-line sort-keys
    home,
    // eslint-disable-next-line sort-keys
    building,
  });
});

effect(() => {
  const homes = homes$.value;
  const buildings = buildings$.value;
  const floors = floors$.value;
  const rooms = rooms$.value;

  // eslint-disable-next-line no-console
  console.log({
    homes,
    // eslint-disable-next-line sort-keys
    buildings,
    floors,
    rooms,
    staticPages,
  });
});
