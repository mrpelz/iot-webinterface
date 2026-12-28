import { Level } from '@iot/iot-monolith/tree';
import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { useCallback, useMemo } from 'preact/hooks';

import { getId, LevelObject, serialized } from '../api.js';
import { api } from '../main.js';
import { TActuator } from '../objects.js';
import { t } from '../state/translation.js';
import {
  useTypedCollector,
  useTypedEmitter,
  useTypedEmitters,
} from './use-api.js';
import { useOffTimer } from './use-off-timer.js';
import { useSettable } from './use-settable.js';

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
type TDevice = LevelObject[Level.DEVICE];

/**
 * What can be switched on and off: its state, as reported, and in words. While
 * it's on, they tell the time left if it goes off by itself, or how many of a
 * group are on. What it `isSet` to differs from that while it `isPending`.
 */
export const useActuator = (
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  actuator: TActuator,
): {
  flip: () => void;
  isOn: boolean;
  isPending: boolean;
  isSet: boolean;
  states: readonly [on: string, off: string];
} => {
  const {
    isPending,
    setValue: isSet = false,
    value,
  } = useSettable(serialized(actuator.main));
  const setFlip = useTypedCollector(serialized(actuator.flip));

  // the device is offline or didn't answer when it was set last
  const { actuatorStaleness } = ensureKeys(actuator, 'actuatorStaleness');
  const { value: isStale } = useTypedEmitter(
    serialized(actuatorStaleness?.stale),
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
      const label = t(($) => $[isOnline === false ? 'offline' : 'unconfirmed']);

      return [label, label];
    }

    if (value === undefined || value === null) return ['—', '—'];

    const on = t(($) => $.on);
    const off = t(($) => $.off);

    if (members.length > 1) {
      const count = members.filter(Boolean).length;

      return [t(($) => $.membersOn, { all: members.length, on: count }), off];
    }

    return [running?.label ?? on, off];
  })();

  return {
    flip: useCallback(() => setFlip(null), [setFlip]),
    isOn: value ?? false,
    isPending,
    isSet,
    states,
  };
};
