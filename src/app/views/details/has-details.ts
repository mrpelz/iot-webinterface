import { isRoomTracking } from '../../objects.js';

const TYPES = [
  'automatedInputLogic',
  'brightness',
  'buzzer',
  'door',
  'dryer',
  'hmmdMotion',
  'humidity',
  'input',
  'inputGrouping',
  'led',
  'ledGrouping',
  'ledRGB',
  'motion',
  'offTimer',
  'output',
  'outputGrouping',
  'pressure',
  'rfReadout',
  'scene',
  'temperature',
  'tvoc',
  'washer',
  'window',
];

/** Whether `Details` has a page of its own for an object. */
export const hasDetails = (object: object): boolean =>
  isRoomTracking(object) ||
  ('$' in object && TYPES.includes(object.$ as string));
