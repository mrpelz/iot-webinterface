/* eslint-disable @typescript-eslint/ban-ts-comment */
import { Match, TExclude } from '@iot/iot-monolith/tree';

import { TSystem } from '../common/types.js';

/**
 * The kinds of objects (by their `$`) which can be shown and controlled.
 */

// @ts-ignore
export type TAppliance = Match<{ $: 'dryer' | 'washer' }, TExclude, TSystem>;

// @ts-ignore
export type TAutomatedInputLogic = Match<
  { $: 'automatedInputLogic' },
  TExclude,
  TSystem
>;

// @ts-ignore
export type TBinaryActuator = Match<
  { $: 'output' | 'outputGrouping' | 'scene' },
  TExclude,
  TSystem
>;

// @ts-ignore
export type TBrightnessActuator = Match<
  { $: 'led' | 'ledGrouping' },
  TExclude,
  TSystem
>;

export type TActuator = TBinaryActuator | TBrightnessActuator;

// @ts-ignore
export type TBinarySensor = Match<
  { $: 'hmmdMotion' | 'input' | 'inputGrouping' | 'motion' },
  TExclude,
  TSystem
>;

// @ts-ignore
export type TButton = Match<
  { $: 'button' | 'buttonPrimitive' },
  TExclude,
  TSystem
>;

// @ts-ignore
export type TMediaDevice = Match<
  { $: 'avr' | 'infoscreen' | 'projector' },
  TExclude,
  TSystem
>;

export type TGuardedMotion = Extract<
  TBinarySensor,
  { triggerAfterCumulativeHMMDTriggers: object }
>;

// @ts-ignore
export type TNumericSensor = Match<
  { $: 'brightness' | 'humidity' | 'pressure' | 'temperature' | 'tvoc' },
  TExclude,
  TSystem
>;

// @ts-ignore
export type TOffTimer = Match<{ $: 'offTimer' }, TExclude, TSystem>;

// @ts-ignore
export type TOpenSensor = Match<{ $: 'door' | 'window' }, TExclude, TSystem>;

type TBuilding = TSystem['wurstHome']['sonninstraße16'];

export type TSun = TBuilding['sunElevation'];

export type TTracker = TBuilding['floorplanTracker'];

/** Who is in a room, it has no `$`. */
export type TRoomTracking = TBuilding['firstFloor']['livingRoom']['tracking'];

export const isRoomTracking = (object: object): object is TRoomTracking =>
  'occupied' in object && 'lastEntry' in object;

// @ts-ignore
export type TRFReadout = Match<{ $: 'rfReadout' }, TExclude, TSystem>;

// so far, only a device of the test room has these, which is excluded from the
// matches above
type TTestDevice =
  TBuilding['firstFloor']['testRoom']['devices']['esp32s3zero'];

export type TBuzzer = TTestDevice['buzzer0'];

export type TRGBLight = TTestDevice['ledRGB1'];

// @ts-ignore
export type TTrigger = Match<{ $: 'triggerElement' }, TExclude, TSystem>;
