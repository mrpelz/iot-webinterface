/* eslint-disable @typescript-eslint/ban-ts-comment */
import { Match, TExclude } from '@iot/iot-monolith/tree';

import { TSystem } from '../common/types.js';

/**
 * The kinds of objects (by their `$`) which can be shown and controlled.
 */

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
export type TNumericSensor = Match<
  { $: 'brightness' | 'humidity' | 'pressure' | 'temperature' | 'tvoc' },
  TExclude,
  TSystem
>;

// @ts-ignore
export type TOffTimer = Match<{ $: 'offTimer' }, TExclude, TSystem>;

// @ts-ignore
export type TOpenSensor = Match<{ $: 'door' | 'window' }, TExclude, TSystem>;

// @ts-ignore
export type TTrigger = Match<{ $: 'triggerElement' }, TExclude, TSystem>;
