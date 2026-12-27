const TYPES = [
  'automatedInputLogic',
  'door',
  'hmmdMotion',
  'input',
  'inputGrouping',
  'led',
  'ledGrouping',
  'motion',
  'offTimer',
  'output',
  'outputGrouping',
  'scene',
  'window',
];

/** Whether `Details` has a page of its own for an object. */
export const hasDetails = (object: object): boolean =>
  '$' in object && TYPES.includes(object.$ as string);
