const TYPES = [
  'automatedInputLogic',
  'door',
  'hmmdMotion',
  'input',
  'motion',
  'offTimer',
  'window',
];

/** Whether `Details` has a page of its own for an object. */
export const hasDetails = (object: object): boolean =>
  '$' in object && TYPES.includes(object.$ as string);
