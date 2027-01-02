import { Match, TExclude } from '@iot/iot-monolith/tree';

import { TSystem } from '../common/types.js';

/**
 * The kinds of objects (by their `$`) which can be shown and controlled.
 */

export type TAppliance = Match<{ $: 'dryer' | 'washer' }, TExclude, TSystem>;

/** It isn't connected, but watched by a camera. */
export type TDishwasher = Match<{ $: 'dishwasher' }, TExclude, TSystem>;

export type TAutomatedInputLogic = Match<
  { $: 'automatedInputLogic' },
  TExclude,
  TSystem
>;

export type TBinaryActuator = Match<
  { $: 'output' | 'outputGrouping' | 'scene' },
  TExclude,
  TSystem
>;

export type TBrightnessActuator = Match<
  { $: 'led' | 'ledGrouping' },
  TExclude,
  TSystem
>;

export type TActuator = TBinaryActuator | TBrightnessActuator;

export type TBinarySensor = Match<
  { $: 'hmmdMotion' | 'input' | 'inputGrouping' | 'motion' },
  TExclude,
  TSystem
>;

export type TButton = Match<
  { $: 'button' | 'buttonPrimitive' },
  TExclude,
  TSystem
>;

export type TMediaDevice = Match<
  { $: 'avr' | 'infoscreen' | 'projector' },
  TExclude,
  TSystem
>;

export type TGuardedMotion = Extract<
  TBinarySensor,
  { triggerAfterCumulativeHMMDTriggers: object }
>;

export type TNumericSensor = Match<
  { $: 'brightness' | 'humidity' | 'pressure' | 'temperature' | 'tvoc' },
  TExclude,
  TSystem
>;

export type TOffTimer = Match<{ $: 'offTimer' }, TExclude, TSystem>;

export type TOpenSensor = Match<{ $: 'door' | 'window' }, TExclude, TSystem>;

type TBuilding = TSystem['wurstHome']['sonninstraße16'];

export type TSun = TBuilding['sunElevation'];

/** What the tracker knows about the whole home. */
export type TTracker = TBuilding['floorplanTracker'];

export type TTrackedCameras = TTracker['cameras'];

export type TTrackedHome = TTracker['home'];

export type TTrackedPerson = TTracker['people']['mrpelz'];

export const isTrackedCameras = (object: object): object is TTrackedCameras =>
  'hallway' in object && 'camera2' in object;

export const isTrackedHome = (object: object): object is TTrackedHome =>
  'lastArrival' in object;

export const isTrackedPerson = (object: object): object is TTrackedPerson =>
  '$' in object && object.$ === 'trackedPerson';

/** Who is in a room. */
export type TRoomTracking = Match<{ $: 'trackedRoom' }, TExclude, TSystem>;

/** The same for a part of a room. */
export type TAreaTracking = Match<{ $: 'trackedSubarea' }, TExclude, TSystem>;

/** A door or window as a camera sees it, apart from any sensor there is. */
export type TTrackedDoor = Match<{ $: 'trackedDoor' }, TExclude, TSystem>;

export type TRFReadout = Match<{ $: 'rfReadout' }, TExclude, TSystem>;

// so far, only a device of the test room has these, which is excluded from the
// matches above
type TTestDevice =
  TBuilding['firstFloor']['testRoom']['devices']['esp32s3zero'];

export type TBuzzer = TTestDevice['buzzer0'];

export type TRGBLight = TTestDevice['ledRGB1'];

export type TTrigger = Match<{ $: 'triggerElement' }, TExclude, TSystem>;
