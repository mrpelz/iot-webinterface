import {
  DEFAULT_MATCH_DEPTH,
  Level,
  Match,
  match,
  TExclude,
  TValueType,
  ValueType,
} from '@iot/iot-monolith/tree';
import {
  ElementSerialization,
  InteractionReference,
  InteractionType,
} from '@iot/iot-monolith/tree-serialization';
import { isPlainObject } from '@mrpelz/misc-utils/oop';
import { SharedWorkerSupported } from '@okikio/sharedworker';
import { batch, ReadonlySignal, Signal, signal } from '@preact/signals';
import { Remote, wrap } from 'comlink';
import { createStore, entries, get } from 'idb-keyval';

import { API_VALUES, API_WORKER_API, TSystem } from '../common/types.js';
import { instanceId } from './main.js';
import { readOnly } from './util/signal.js';
import { isSafari } from './util/useragent.js';

const WEB_API_UUID = 'c4218bec-e940-4d68-8807-5c43b2aee27b';
const OBSERVE_NOTIFIER = 'c3a428eb-544e-4d11-927d-4aefcd81210c';

const NO_VALUE = signal(undefined) as ReadonlySignal<undefined>;

export type LevelObject = {
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  [Level.AREA]: Match<{ level: Level.AREA }, TExclude, TSystem>;
  [Level.BUILDING]: Match<{ level: Level.BUILDING }, TExclude, TSystem>;
  [Level.DEVICE]: Match<{ level: Level.DEVICE }, TExclude, TSystem>;
  [Level.ELEMENT]: Match<{ level: Level.ELEMENT }, TExclude, TSystem>;
  [Level.FLOOR]: Match<{ level: Level.FLOOR }, TExclude, TSystem>;
  [Level.HOME]: Match<{ level: Level.HOME }, TExclude, TSystem>;
  [Level.NONE]: Match<{ level: Level.NONE }, TExclude, TSystem>;
  [Level.PROPERTY]: Match<{ level: Level.PROPERTY }, TExclude, TSystem>;
  [Level.ROOM]: Match<{ level: Level.ROOM }, TExclude, TSystem>;
  [Level.SYSTEM]: Match<{ level: Level.SYSTEM }, TExclude, TSystem>;
};

export type AnyObject = Match<object, TExclude, TSystem>;

export class Api {
  private readonly _api: Remote<API_WORKER_API>;
  private _hierarchy?: TSystem;
  private readonly _notifier: BroadcastChannel;
  private _paths?: Map<string, string[][]>;
  private readonly _stateStore = createStore('api_state', 'state');
  private readonly _values = new Map<string, Signal<unknown>>();
  private readonly _valuesStore = createStore('api_values', 'values');

  readonly isInit: Promise<void>;
  readonly isWebsocketOnline$: ReadonlySignal<boolean>;

  constructor() {
    const workerName =
      SharedWorkerSupported && !isSafari ? 'api' : `api_${instanceId}`;

    this._api = wrap(
      SharedWorkerSupported && !isSafari
        ? new SharedWorker(
            new URL(
              '../workers/api.js',
              import.meta.url,
            ) /* webpackChunkName: 'api' */,
            { name: workerName },
          ).port
        : new Worker(
            new URL(
              '../workers/api.js',
              import.meta.url,
            ) /* webpackChunkName: 'api' */,
            { name: workerName },
          ),
    );

    this._notifier = new BroadcastChannel(`${OBSERVE_NOTIFIER}_${workerName}`);

    const isWebsocketOnline$ = signal(false);
    this.isWebsocketOnline$ = readOnly(isWebsocketOnline$);

    // the last known ones, until the worker has sent the current ones
    const storedValues = this._loadStoredValues();

    this._notifier.addEventListener(
      'message',
      ({ data }: MessageEvent<API_VALUES | string>) => {
        if (Array.isArray(data)) {
          batch(() => {
            for (const [reference, value] of data) {
              this._getValue(reference).value = value;
            }
          });
        } else if (data === 'online' || data === 'offline') {
          isWebsocketOnline$.value = data === 'online';
        }
      },
    );

    // waits for its answer, as a message can be missed right at the start
    const init = async () => {
      isWebsocketOnline$.value = await this._api.init();
      this._hierarchy = await get('hierarchy', this._stateStore);

      await storedValues;
    };
    this.isInit = init();
  }

  // All places an object is found at, by its `$id`. Lists are left out, they
  // only refer to what has its place elsewhere.
  private _findPaths(id: string): string[][] {
    if (!this._paths) {
      const paths = new Map<string, string[][]>();

      const visit = (object: object, path: string[]) => {
        if ('$id' in object) {
          const { $id } = object as { $id: string };
          paths.set($id, [...(paths.get($id) ?? []), path]);
        }

        for (const [key, value] of Object.entries(object)) {
          // what automations refer to is also in there
          if (key === 'internal') continue;

          if (isPlainObject(value) && !Array.isArray(value)) {
            visit(value, [...path, key]);
          }
        }
      };

      if (this.hierarchy) visit(this.hierarchy, []);
      this._paths = paths;
    }

    return this._paths.get(id) ?? [];
  }

  // one signal for everybody, so what is shown later has its value at once
  private _getValue(reference: string): Signal<unknown> {
    const value$ = this._values.get(reference) ?? signal();
    this._values.set(reference, value$);

    return value$;
  }

  private async _loadStoredValues() {
    const values = await entries<string, unknown>(this._valuesStore);

    for (const [reference, value] of values) {
      // the worker was faster
      if (this._values.has(reference)) continue;

      this._getValue(reference).value = value;
    }
  }

  get hierarchy(): TSystem | undefined {
    return this._hierarchy;
  }

  clearStores(): Promise<void> {
    return this._api.clearStores();
  }

  collector$<T>(reference?: string): (value: T) => void {
    return (value) => {
      if (!reference) return;

      this._api.triggerCollector(reference, value);
    };
  }

  emitter$<T>(reference?: string): ReadonlySignal<T | undefined> {
    return reference
      ? (this._getValue(reference) as ReadonlySignal<T | undefined>)
      : NO_VALUE;
  }

  /** The device something is a part of. */
  findDevice(id: string): object | undefined {
    const path = this.findDevicePath(id);

    return path && this.getObject([...path.slice(0, -1), 'device']);
  }

  /**
   * Where something is as a part of a device, e.g. `[…, 'devices',
   * 'ceilingLight', 'relay']`, no matter what else refers to it.
   */
  findDevicePath(id: string): string[] | undefined {
    return this._findPaths(id).find((path) => path.at(-3) === 'devices');
  }

  /** An object by its `$id`. */
  findObject(id: string): AnyObject | undefined {
    const path = this.findPath(id);

    return path && (this.getObject(path) as AnyObject);
  }

  /**
   * Where an object is: not all have a main reference (`$path`), e.g. what a
   * device can do without a room using it.
   */
  findPath(id: string): string[] | undefined {
    return this._findPaths(id).at(0);
  }

  /** An object by its place in the hierarchy (`$path`). */
  getObject(path: PropertyKey[]): object | undefined {
    // eslint-disable-next-line unicorn/no-array-reduce
    return path.reduce<object | undefined>(
      (object, key) => object?.[key as keyof typeof object],
      this.hierarchy,
    );
  }

  /** Whether an object can be found somewhere in a place of the hierarchy. */
  isWithin(id: string, place: PropertyKey[]): boolean {
    return this._findPaths(id).some((path) =>
      place.every((segment, index) => segment === path[index]),
    );
  }

  match<
    P extends object,
    E,
    R extends object = TSystem,
    D extends number = typeof DEFAULT_MATCH_DEPTH,
  >(
    pattern: P,
    exclude: E,
    root = this.hierarchy as R,
    depth = DEFAULT_MATCH_DEPTH as D,
  ): Match<P, E, R, D>[] {
    return match(pattern, exclude, root, depth);
  }

  typedCollector$<
    T extends {
      setState: InteractionReference<string, InteractionType.COLLECT>;
      valueType: ValueType;
    },
  >(object?: T | undefined): (value: TValueType[T['valueType']]) => void {
    return this.collector$(object?.setState.reference);
  }

  typedCollectorEmitter$<
    T extends {
      setState: InteractionReference<string, InteractionType.COLLECT>;
      valueType: ValueType;
    },
  >(
    object?: T | undefined,
  ): ReadonlySignal<TValueType[T['valueType']] | undefined> {
    return this.emitter$(object?.setState.reference);
  }

  typedCollectorNullable$<
    T extends {
      $isNullable: true;
      setState: InteractionReference<string, InteractionType.COLLECT>;
      valueType: ValueType;
    },
  >(
    object?: T | undefined,
  ): (value: TValueType[T['valueType']] | null) => void {
    return this.collector$(object?.setState.reference);
  }

  typedEmitter$<
    T extends {
      state: InteractionReference<string, InteractionType.EMIT>;
      valueType: ValueType;
    },
  >(
    object?: T | undefined,
  ): ReadonlySignal<TValueType[T['valueType']] | undefined> {
    return this.emitter$(object?.state.reference);
  }

  webSocketCount$(): ReadonlySignal<number | undefined> {
    return this.emitter$(WEB_API_UUID);
  }
}

export const serialized = <T>(value: T): ElementSerialization<T> =>
  value as ElementSerialization<T>;

/** Every object of the hierarchy has an `$id`, which is also its route. */
export const getId = (object: object): string =>
  (object as { $id: string }).$id;

export const sortBy = <T extends object, K extends keyof Required<T>>(
  input: readonly T[],
  property: K,
  list: readonly T[K][],
): Record<'all' | 'listedResults' | 'unlistedResults', T[]> => {
  const listedResultsCollection: T[][] = [];

  for (const listItem of list) {
    const matchingObject = input.filter(
      (object) => property in object && object[property] === listItem,
    );
    if (match.length === 0) continue;

    listedResultsCollection.push(matchingObject);
  }

  const listedResults = listedResultsCollection.flat();

  const unlistedResults: T[] = [];

  for (const object of input) {
    if (!(property in object)) continue;

    const value = object[property];
    if (!value || list.includes(value)) continue;

    unlistedResults.push(object);
  }

  return {
    get all() {
      return [listedResults, unlistedResults].flat();
    },
    listedResults,
    unlistedResults,
  };
};
