import { ensureKeys } from '@mrpelz/misc-utils/oop';

import { serialized } from '../api.js';
import { TActuator, TMediaDevice } from '../objects.js';
import { t } from '../state/translation.js';
import { useActuator } from './use-actuator.js';
import { useTypedEmitter } from './use-api.js';

// what else a projector tells than being on or off
const getTransition = (state?: string | null) => {
  if (state === 'warm-up') return 'warming';

  return state === 'cooling' ? 'cooling' : undefined;
};

/** What switches a media device, each has another name for that. */
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
export const getPower = (device: TMediaDevice): TActuator =>
  'on' in device ? device.on : device.power;

/**
 * A media device: switched like any other actuator, but there is more to tell
 * about it. Each only tells some of these.
 */
export const useMedia = (
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  device: TMediaDevice,
): ReturnType<typeof useActuator> & {
  isConnected?: boolean | null;
  isMasked?: boolean | null;
} => {
  const { isSocketConnected } = ensureKeys(device, 'isSocketConnected');
  const { masked } = ensureKeys(device, 'masked');
  const { state } = ensureKeys(device, 'state');
  const { value: isConnected } = useTypedEmitter(
    serialized(isSocketConnected?.main),
  );
  const { value: isMasked } = useTypedEmitter(serialized(masked?.main));
  const { value: stateValue } = useTypedEmitter(serialized(state?.main));

  const actuator = useActuator(getPower(device));
  const [onLabel, offLabel] = actuator.states;

  const states = ((): [string, string] => {
    if (isConnected === false) {
      return [t(($) => $.offline), t(($) => $.offline)];
    }

    const transition = getTransition(stateValue);
    if (transition) return [t(($) => $[transition]), t(($) => $[transition])];

    return [isMasked ? t(($) => $.masked) : onLabel, offLabel];
  })();

  return { ...actuator, isConnected, isMasked, states };
};
