import type { TSystem } from '@iot/iot-monolith';
import type { ElementSerialization } from '@iot/iot-monolith/tree-serialization';

declare global {
  interface ServiceWorkerGlobalScope {
    __WB_DISABLE_DEV_LOGS?: boolean;
  }
}

export type { TSystem };

// https://stackoverflow.com/a/50375286
export type UnionToIntersection<U> =
(U extends any ? (x: U)=>void : never) extends ((x: infer I)=>void) ? I : never;

export type Flags = {
  absoluteTimes: boolean;
  apiBaseUrl: string | null;
  debug: boolean;
  hallwayStreamEnable: boolean;
  inactivityTimeout: number | null;
  language: string | null;
  screensaverEnable: boolean;
  screensaverRandomizePosition: boolean;
  startPage: string | null;
  theme: string | null;
  updateCheckInterval: number | null;
  updateUnattended: boolean;
};

export type PushSubscribeResult = {
  applicationServerKey?: string;
  pushSubscription: PushSubscriptionJSON;
  success: boolean;
  topics: string[];
}

export type SW_API = {
  clearNotifications: (tags?: string[]) => Promise<void>;
  pushSubscribe: (topics?: string[]) => Promise<PushSubscribeResult | undefined>;
  reload: () => Promise<void>;
  removeRegistration: () => Promise<void>;
  showNotification: ServiceWorkerRegistration['showNotification'];
};

/** Values by the references of what they belong to. */
export type API_VALUES = [reference: string, value: unknown][];

export abstract class API_WORKER_API {
  clearStores: () => Promise<void>;
  init: () => Promise<void>;
  onConnection: () => Promise<void>;
  triggerCollector: <T>(reference: string, value: T) => Promise<void>;
};
