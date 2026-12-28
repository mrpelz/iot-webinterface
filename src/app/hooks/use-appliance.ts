import { serialized } from '../api.js';
import { TAppliance } from '../objects.js';
import { useTypedEmitter } from './use-api.js';

// the stages worth showing, each from this number on: there are more, and some
// numbers aren't known
const STAGES = {
  dryer: { cooling: 0x05, drying: 0x01, finished: 0x0a },
  washer: { finished: 0x0d, rinsing: 0x05, spinning: 0x0c, washing: 0x01 },
} as const;

type Stage = {
  [K in keyof typeof STAGES]: keyof (typeof STAGES)[K];
}[keyof typeof STAGES];

const getStages = ($: keyof typeof STAGES) =>
  (Object.entries(STAGES[$]) as [Stage, number][]).toSorted(
    ([, a], [, b]) => a - b,
  );

/** What a washer or dryer does: its state, its stages, how long it takes. */
export const useAppliance = (
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  appliance: TAppliance,
): {
  isRunning: boolean;
  remainingMinutes?: number;
  stage?: Stage;
  stages: Stage[];
  state: 'finished' | 'offline' | 'off' | 'paused' | 'running' | 'selecting';
} => {
  const { $, isOn, isRunningExcludingFreshFinish, isSocketConnected } =
    appliance;

  const { value: isConnected } = useTypedEmitter(
    serialized(isSocketConnected.main),
  );
  const { value: isOnValue } = useTypedEmitter(serialized(isOn));
  const { value: isRunningValue } = useTypedEmitter(
    serialized(isRunningExcludingFreshFinish),
  );
  const { value: runMode } = useTypedEmitter(
    serialized(appliance.runModeReadable),
  );
  const { value: stageNumber } = useTypedEmitter(serialized(appliance.stage));
  const { value: remaining } = useTypedEmitter(
    serialized(appliance.remainingMinutes),
  );

  const stages = getStages($);
  const stage = stages.findLast(([, from]) => Number(stageNumber) >= from)?.[0];

  const state = (() => {
    if (isConnected === false) return 'offline';
    if (isRunningValue) return runMode === 'PAUSED' ? 'paused' : 'running';
    if (!isOnValue) return 'off';

    // it may still turn the laundry from time to time, until it's switched off
    return stage === 'finished' && runMode !== 'SELECTING'
      ? 'finished'
      : 'selecting';
  })();

  return {
    isRunning: isRunningValue ?? false,
    remainingMinutes: typeof remaining === 'number' ? remaining : undefined,
    stage,
    stages: stages.map(([name]) => name),
    state,
  };
};
