import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { useCallback, useMemo } from 'preact/hooks';

import { serialized } from '../api.js';
import { TActuator } from '../objects.js';
import { getLabel } from '../state/translation.js';
import { useTypedCollector, useTypedEmitter } from './use-api.js';

/** What can be switched on and off: its state, as reported, and in words. */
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

  // set by the backend, but not confirmed by the device yet
  const { actuatorStaleness } = useMemo(
    () => ensureKeys(actuator, 'actuatorStaleness'),
    [actuator],
  );
  const { value: isLoading } = useTypedEmitter(
    serialized(actuatorStaleness?.loading),
  );

  const setFlip = useTypedCollector(serialized(actuator.flip));

  const isUnknown = value === undefined || value === null;

  return {
    flip: useCallback(() => setFlip(null), [setFlip]),
    isOn: value ?? false,
    states: useMemo(() => {
      if (isLoading) return ['…', '…'];
      if (isUnknown) return ['—', '—'];

      return [getLabel('on'), getLabel('off')];
    }, [isLoading, isUnknown]),
  };
};
