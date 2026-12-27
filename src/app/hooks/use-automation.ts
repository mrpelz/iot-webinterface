import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { useCallback, useMemo } from 'preact/hooks';

import { serialized } from '../api.js';
import { TAutomatedInputLogic } from '../objects.js';
import { useTypedCollector, useTypedEmitter } from './use-api.js';
import { useOffTimer } from './use-off-timer.js';

/**
 * A light switched by sensors: `timerOutput` switches it off. Switching it by
 * hand disables the automation until `timerAutomation` has run out.
 */
export const useAutomation = (
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  automation: TAutomatedInputLogic,
): {
  cancel: () => void;
  flip: () => void;
  isEnabled: boolean;
  isRunning: boolean;
  running: ReturnType<typeof useOffTimer>['running'];
  state: 'off' | 'offBySchedule' | 'on' | 'paused' | 'turningOff';
} => {
  const { automationEnable, timerAutomation, timerOutput } = automation;

  // not every automation has a schedule
  const { scheduled } = useMemo(
    () => ensureKeys(automationEnable, 'scheduled'),
    [automationEnable],
  );

  const { value: isEnabled } = useTypedEmitter(
    serialized(automationEnable.main),
  );
  const { value: isPermanent } = useTypedEmitter(
    serialized(automationEnable.permanent),
  );
  const { value: isScheduled } = useTypedEmitter(serialized(scheduled));

  const setPermanent = useTypedCollector(
    serialized(automationEnable.permanent),
  );

  const { cancel, running: runningOutput } = useOffTimer(timerOutput);
  const { running: runningAutomation } = useOffTimer(timerAutomation);

  const isDisabled = !isPermanent || isScheduled === false;

  const state = (() => {
    if (isEnabled) return runningOutput ? 'turningOff' : 'on';
    if (!isPermanent) return 'off';
    if (isScheduled === false) return 'offBySchedule';

    return 'paused';
  })();

  return {
    cancel,
    flip: useCallback(
      () => setPermanent(!isPermanent),
      [isPermanent, setPermanent],
    ),
    isEnabled: isEnabled ?? false,
    isRunning: Boolean(isEnabled && runningOutput),
    running: (() => {
      if (isEnabled) return runningOutput;

      return isDisabled ? undefined : runningAutomation;
    })(),
    state,
  };
};
