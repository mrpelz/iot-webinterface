/* eslint-disable @typescript-eslint/ban-ts-comment */
import { computed, effect, signal } from '@preact/signals';
import { expose } from 'comlink';
import { clear, createStore, set, setMany } from 'idb-keyval';
import rSock, { WebSocketEvent } from 'resilient-websocket';

import type { API_VALUES, API_WORKER_API, TSystem } from '../common/types.js';
import { getFlags } from './util.js';

if (module.hot) module.hot.accept();

const ResilientWebSocket = rSock as unknown as typeof rSock.default;

declare const self: SharedWorkerGlobalScope;

// make timers work in 'resilient-websocket' library
Object.defineProperty(globalThis, 'window', { value: self });

const WEB_API_UUID = 'c4218bec-e940-4d68-8807-5c43b2aee27b';
const OBSERVE_NOTIFIER = 'c3a428eb-544e-4d11-927d-4aefcd81210c';

const PATH_HIERARCHY = '/api/hierarchy';
const PATH_STREAM = '/api/stream';
const PATH_VALUES = '/api/values';

const WEBSOCKET_PING_INTERVAL = 1000;
// Received values are passed on together, no more often than that. Before, it's
// waited a moment for those which belong to the first one.
const VALUES_INTERVAL = 150;
const VALUES_WAIT = 20;

const sleep = () =>
  new Promise((resolve) =>
    setTimeout(() => resolve(undefined), WEBSOCKET_PING_INTERVAL),
  );

class Api implements API_WORKER_API {
  private static async _retry<T>(
    handler: () => Promise<T>,
    tries = 10,
  ): Promise<T> {
    if (tries <= 0) {
      const error = new Error('_retry giving up');
      // eslint-disable-next-line no-console
      console.warn(error);

      throw error;
    }

    try {
      return handler();
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error(new Error('_retry error', { cause: error }));

      await sleep();
      return Api._retry(handler, tries - 1);
    }
  }

  // the latest of each since they were passed on last
  private readonly _collectedValues = new Map<string, unknown>();
  private readonly _init: Promise<void>;
  private _lastPassedOn = 0;
  private readonly _notifier = new BroadcastChannel(
    `${OBSERVE_NOTIFIER}_${self.name}`,
  );

  private readonly _stateStore = createStore('api_state', 'state');
  private readonly _valuesStore = createStore('api_values', 'values');
  private _valuesTimeout?: ReturnType<typeof setTimeout>;
  private _webSocket?: InstanceType<typeof ResilientWebSocket>;
  private readonly _websocketOnline = signal<boolean>(false);
  private readonly _websocketStatus = computed(() =>
    this._websocketOnline.value ? 'online' : 'offline',
  );

  constructor() {
    this._init = this._getHierarchy();

    effect(() => {
      this._notifier.postMessage(this._websocketStatus.value);
    });

    this._initWebSocket();
  }

  // Switching a group brings lots of values, one after the other: the app would
  // be rendered again for each of them.
  private _collectValue(reference: string, value: unknown): void {
    this._collectedValues.set(reference, value);

    this._valuesTimeout ??= setTimeout(
      () => {
        this._valuesTimeout = undefined;
        this._lastPassedOn = Date.now();

        this._setValues(Array.from(this._collectedValues));
        this._collectedValues.clear();
      },
      Math.max(VALUES_WAIT, this._lastPassedOn + VALUES_INTERVAL - Date.now()),
    );
  }

  // @ts-ignore
  private async _getHierarchy(): Promise<void> {
    const { debug, apiBaseUrl } = await getFlags();

    if (!navigator.onLine) return;

    await set(
      'hierarchy',
      await Api._retry(async () => {
        // @ts-ignore
        const hierarchy = await fetch(
          new URL(PATH_HIERARCHY, apiBaseUrl ?? self.location.href),
        ).then((response) => response.json() as Promise<TSystem>);

        // eslint-disable-next-line no-console
        if (debug) console.debug(hierarchy);

        return hierarchy;
      }),
      this._stateStore,
    );
  }

  private async _getValues(): Promise<void> {
    const { debug, apiBaseUrl } = await getFlags();

    return Api._retry(async () => {
      const values = await fetch(
        new URL(PATH_VALUES, apiBaseUrl ?? self.location.href),
      ).then((response) => response.json() as Promise<Record<string, unknown>>);

      // eslint-disable-next-line no-console
      if (debug) console.debug(values);

      await this._setValues(Object.entries(values));
    }, Number.POSITIVE_INFINITY);
  }

  private async _initWebSocket(): Promise<void> {
    const { apiBaseUrl, debug } = await getFlags();

    const wsUrl = new URL(PATH_STREAM, apiBaseUrl ?? self.location.href);
    wsUrl.protocol = wsUrl.protocol === 'https:' ? 'wss:' : 'ws:';

    // eslint-disable-next-line no-console
    if (debug) console.debug('WebSocket URL', wsUrl.href);

    this._webSocket = new ResilientWebSocket(wsUrl.href, {
      pingEnabled: true,
      pingInterval: WEBSOCKET_PING_INTERVAL,
      pingMessage: WEB_API_UUID,
      pongMessage: WEB_API_UUID,
      pongTimeout: WEBSOCKET_PING_INTERVAL * 3,
    });

    this._webSocket.on(WebSocketEvent.CONNECTION, async () => {
      // eslint-disable-next-line no-console
      if (debug) console.debug('WebSocket opened');

      await this._getValues();
      this._websocketOnline.value = true;
    });

    this._webSocket.on(WebSocketEvent.CLOSE, () => {
      // eslint-disable-next-line no-console
      if (debug) console.debug('WebSocket closed');

      this._websocketOnline.value = false;
    });

    this._webSocket.on(WebSocketEvent.ERROR, () => {
      // eslint-disable-next-line no-console
      if (debug) console.debug('WebSocket error');

      this._websocketOnline.value = false;
    });

    this._webSocket.on(WebSocketEvent.MESSAGE, (data) => {
      // eslint-disable-next-line no-console
      if (debug) console.debug('WebSocket message', data);

      try {
        const data_ = JSON.parse(data);
        if (!Array.isArray(data_)) return;

        const [reference, value] = data_;
        this._collectValue(reference, value);
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error('WebSocket incoming message error', error);
      }
    });
  }

  // stored too, for the next start
  private async _setValues(values: API_VALUES): Promise<void> {
    this._notifier.postMessage(values);
    await setMany(values, this._valuesStore);
  }

  clearStores(): Promise<void> {
    return Promise.all([
      clear(this._stateStore),
      clear(this._valuesStore),
    ]).then(() => {
      // noop
    });
  }

  /** Once the hierarchy is stored, tells whether the backend is connected. */
  async init(): Promise<boolean> {
    await this._init;

    return this._websocketOnline.value;
  }

  async triggerCollector<T>(reference: string, value: T) {
    const { debug } = await getFlags();

    // eslint-disable-next-line no-console
    if (debug) console.debug('triggerCollector', { reference, value });

    this._webSocket?.send(JSON.stringify([reference, value] as const));
  }
}

const api: API_WORKER_API = new Api();

self.addEventListener('connect', async ({ ports: [port] }) => {
  const { debug } = await getFlags();

  // eslint-disable-next-line no-console
  if (debug) console.debug('new connection');

  expose(api, port);
});

if (!('SharedWorkerGlobalScope' in self)) expose(api);
