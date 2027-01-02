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
  boldText: boolean;
  contrast: string | null;
  debug: boolean;
  differentiateWithoutColor: boolean;
  globalStreams: readonly string[] | null;
  inactivityTimeout: number | null;
  language: string | null;
  motionEffects: string | null;
  overlayDetails: boolean;
  overlayDetection: boolean;
  overlayDevices: boolean;
  overlayDoors: boolean;
  overlayPeople: boolean;
  overlayRooms: boolean;
  overlayTrails: boolean;
  region: string | null;
  screensaverClock: boolean;
  screensaverContent: 'grid' | 'map' | 'room' | 'stream';
  screensaverEnable: boolean;
  screensaverGrid: readonly string[] | null;
  screensaverRoom: string;
  screensaverRotateMap: boolean;
  screensaverStream: string;
  startPage: string | null;
  streamTransport: string | null;
  textSize: string | null;
  theme: string | null;
  transparency: string | null;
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
  init: () => Promise<boolean>;
  triggerCollector: <T>(reference: string, value: T) => Promise<void>;
};
