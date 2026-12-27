import { Level } from '@iot/iot-monolith/tree';
import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { useCallback, useMemo } from 'preact/hooks';

import { getId, LevelObject, serialized } from '../api.js';
import { api } from '../main.js';
import { TActuator } from '../objects.js';
import { getLabel, getTranslationFallback } from '../state/translation.js';
import {
  useTypedCollector,
  useTypedEmitter,
  useTypedEmitters,
} from './use-api.js';
import { useOffTimer } from './use-off-timer.js';

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
type TDevice = LevelObject[Level.DEVICE];

/**
 * What can be switched on and off: its state, as reported, and in words. While
 * it's on, they tell the time left if it goes off by itself, or how many of a
 * group are on.
 */
export const useActuator = (
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  actuator: TActuator,
): {
  flip: () => void;
  isOn: boolean;
  states: readonly [on: string, off: string];
} => {
  const { value } = useTypedEmitter(serialized(actuator.main));
  const setFlip = useTypedCollector(serialized(actuator.flip));

  // `stale`: the device is offline or didn't answer when it was set last,
  // `loading`: it hasn't confirmed yet what was set
  const { actuatorStaleness } = ensureKeys(actuator, 'actuatorStaleness');
  const { value: isStale } = useTypedEmitter(
    serialized(actuatorStaleness?.stale),
  );
  const { value: isLoading } = useTypedEmitter(
    serialized(actuatorStaleness?.loading),
  );

  const device = useMemo(() => api.findDevice(getId(actuator)), [actuator]);
  const { online } = ensureKeys((device ?? {}) as TDevice, 'online');
  const { value: isOnline } = useTypedEmitter(serialized(online?.main));

  const { lights = [] } = ensureKeys(actuator, 'lights');
  const { outputs = lights } = ensureKeys(actuator, 'outputs');
  const members = useTypedEmitters(outputs.map(({ main }) => serialized(main)));

  const { offTimer } = ensureKeys(actuator, 'offTimer');
  const { running } = useOffTimer(offTimer);

  const states = ((): [string, string] => {
    if (isStale) {
      const label = getLabel(isOnline === false ? 'offline' : 'unconfirmed');

      return [label, label];
    }

    if (isLoading) return ['…', '…'];
    if (value === undefined || value === null) return ['—', '—'];

    const on = getLabel('on');
    const off = getLabel('off');

    if (members.length > 1) {
      const count = members.filter(Boolean).length;
      const of = getTranslationFallback('of').value;

      return [`${count} ${of} ${members.length}`, off];
    }

    return [running?.label ?? on, off];
  })();

  return {
    flip: useCallback(() => setFlip(null), [setFlip]),
    isOn: value ?? false,
    states,
  };
};
