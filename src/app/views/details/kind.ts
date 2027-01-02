import {
  isTrackedCameras,
  isTrackedHome,
  isTrackedPerson,
} from '../../objects.js';

// they have settings, or lead to something else
const PAGES = [
  'automatedInputLogic',
  'avr',
  'buzzer',
  'dryer',
  'infoscreen',
  'inputGrouping',
  'led',
  'ledGrouping',
  'ledRGB',
  'offTimer',
  'output',
  'outputGrouping',
  'projector',
  'scene',
  'washer',
];

// there is only something to be read
const LAYERS = [
  'brightness',
  'dishwasher',
  'door',
  'hmmdMotion',
  'humidity',
  'input',
  'motion',
  'pressure',
  'rfReadout',
  'sunElevation',
  'temperature',
  'trackedDoor',
  'trackedRoom',
  'trackedSubarea',
  'triggerElement',
  'tvoc',
  'window',
];

/**
 * How to show the `Details` of an object, if there are any: on a page of their
 * own, or in a `Layer` above the page.
 */
export const getDetailsKind = (
  object: object,
): 'layer' | 'page' | undefined => {
  if (
    isTrackedCameras(object) ||
    isTrackedHome(object) ||
    isTrackedPerson(object)
  ) {
    return 'layer';
  }

  if (!('$' in object)) return undefined;

  const { $ } = object as { $: string };

  // some motion sensors have a threshold to be set
  if (PAGES.includes($) || 'triggerAfterCumulativeHMMDTriggers' in object) {
    return 'page';
  }

  return LAYERS.includes($) ? 'layer' : undefined;
};
