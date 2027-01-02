import { effect, Signal, signal } from '@preact/signals';
import { clear as clear_, createStore, del, get, set } from 'idb-keyval';

import type { Flags } from '../../common/types.js';

const store = createStore('flags', 'flags');

const defaultFlags: Flags = {
  absoluteTimes: false,
  apiBaseUrl: null,
  boldText: false,
  contrast: null,
  debug: false,
  differentiateWithoutColor: false,
  globalStreams: null,
  inactivityTimeout: null,
  language: null,
  motionEffects: null,
  overlayDetails: false,
  overlayDetection: false,
  overlayDevices: false,
  overlayDoors: false,
  overlayPeople: true,
  overlayRooms: false,
  overlayTrails: false,
  region: null,
  screensaverClock: true,
  screensaverContent: 'map',
  screensaverEnable: false,
  screensaverGrid: null,
  screensaverRoom: 'livingRoom',
  screensaverRotateMap: true,
  screensaverStream: 'camera.flur',
  startPage: null,
  streamTransport: null,
  textSize: null,
  theme: null,
  transparency: null,
  updateCheckInterval: null,
  updateUnattended: false,
};

const hashFlags = new URLSearchParams(location.hash.slice(1));
const queryFlags = new URLSearchParams(location.search);

export const flags$ = Object.fromEntries(
  Object.entries(defaultFlags).map(([key, value]) => {
    const externalValue = (() => {
      const payload = hashFlags.get(key) ?? queryFlags.get(key);
      if (!payload) return undefined;

      try {
        return JSON.parse(payload);
      } catch {
        return undefined;
      }
    })();

    return [key, signal(externalValue ?? value)] as const;
  }),
) as { [K in keyof Flags]: Signal<Flags[K]> };

export type ObservableFlags = typeof flags$;

const isMeaningfulValue = (key: keyof Flags, input: unknown) => {
  if (input === undefined) return false;

  const defaultValue = defaultFlags[key];
  if (input === defaultValue) return false;

  return true;
};

const writeIfMeaningful = (key: keyof Flags, value: unknown) => {
  if (isMeaningfulValue(key, value)) {
    set(key, value, store);
  } else {
    del(key, store);
  }
};

export const flagsLoaded = Promise.all(
  Object.entries(flags$).map(([key_, aSignal]) => {
    const key = key_ as keyof Flags;

    const result = (async () => {
      const oldValue = await get(key, store);
      if (oldValue === undefined) return;

      aSignal.value = oldValue;
    })();

    writeIfMeaningful(key, aSignal.value);
    effect(() => {
      writeIfMeaningful(key, aSignal.value);
    });

    return result;
  }),
)
  .catch()
  .then(() => undefined);

/** Whether something else than the default was chosen. */
export const areChanged = (keys: readonly (keyof Flags)[]): boolean =>
  keys.some((key) => isMeaningfulValue(key, flags$[key].value));

export const resetFlags = (keys: readonly (keyof Flags)[]): void => {
  for (const key of keys) {
    (flags$[key] as Signal<unknown>).value = defaultFlags[key];
  }
};

/** What was set for a flag that isn't there anymore. It's only told once. */
export const takeOldFlag = async (key: string): Promise<unknown> => {
  const value = await get(key, store);
  await del(key, store);

  return value;
};

addEventListener('hashchange', ({ newURL }) => {
  for (const [key_, payload] of new URLSearchParams(
    new URL(newURL).hash.slice(1),
  ).entries()) {
    const key = key_ as keyof Flags;

    const value = (() => {
      try {
        return JSON.parse(payload);
      } catch {
        return undefined;
      }
    })();

    flags$[key].value = value;
  }
});

export const clear = (): Promise<void> => clear_(store);
