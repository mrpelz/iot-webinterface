import { useCallback } from 'preact/hooks';

import { serialized } from '../api.js';
import { TOffTimer } from '../objects.js';
import { useTypedCollector, useTypedEmitter } from './use-api.js';
import {
  nextSecondIncrement,
  useDurationLabel,
  useTimeIncrement,
} from './use-time-label.js';

/** A timer, if there is one: `running` is only set while it is, times are in milliseconds. */
export const useOffTimer = (
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  timer?: TOffTimer,
): {
  cancel: () => void;
  flip: () => void;
  isEnabled: boolean;
  restart: () => void;
  running?: { duration: number; label: string; remaining: number };
} => {
  const { value: isEnabled = false } = useTypedEmitter(serialized(timer?.main));
  const { value: isActive } = useTypedEmitter(serialized(timer?.active.main));
  const { value: start } = useTypedEmitter(serialized(timer?.triggerTime.main));
  const { value: end } = useTypedEmitter(serialized(timer?.runoutTime.main));

  const setCancel = useTypedCollector(serialized(timer?.active.cancel.main));
  const setRestart = useTypedCollector(serialized(timer?.active.reset.main));
  const setFlip = useTypedCollector(serialized(timer?.flip.main));

  const isRunning = Boolean(isActive && start && end);
  const now = useTimeIncrement(isRunning ? nextSecondIncrement : undefined);

  const remaining = Math.max(0, (end ?? 0) - (now?.getTime() ?? 0));
  const label = useDurationLabel(remaining, 'digital');

  return {
    cancel: useCallback(() => setCancel(null), [setCancel]),
    flip: useCallback(() => setFlip(null), [setFlip]),
    isEnabled,
    restart: useCallback(() => setRestart(null), [setRestart]),
    running:
      isRunning && start && end
        ? { duration: end - start, label, remaining }
        : undefined,
  };
};
