const TYPES = [
  'automatedInputLogic',
  'door',
  'hmmdMotion',
  'input',
  'motion',
  'offTimer',
  'window',
];

/** Whether `Details` has something to show for an object. */
export const hasDetails = (object: object): boolean =>
  'offTimer' in object || ('$' in object && TYPES.includes(object.$ as string));
