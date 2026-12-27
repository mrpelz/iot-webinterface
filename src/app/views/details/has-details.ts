const TYPES = [
  'automatedInputLogic',
  'brightness',
  'door',
  'hmmdMotion',
  'humidity',
  'input',
  'inputGrouping',
  'led',
  'ledGrouping',
  'motion',
  'offTimer',
  'output',
  'outputGrouping',
  'pressure',
  'scene',
  'temperature',
  'tvoc',
  'window',
];

/** Whether `Details` has a page of its own for an object. */
export const hasDetails = (object: object): boolean =>
  '$' in object && TYPES.includes(object.$ as string);
