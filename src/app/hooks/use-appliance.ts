import { epochs } from '@mrpelz/modifiable-date';

import { serialized } from '../api.js';
import { TAppliance } from '../objects.js';
import { useTypedEmitter } from './use-api.js';
import { nextMinuteIncrement, useTimeIncrement } from './use-time-label.js';

// the stages worth showing, each from this number on: there are more, and some
// numbers aren't known
const STAGES = {
  dryer: { cooling: 0x05, drying: 0x01, finished: 0x0a },
  washer: { finished: 0x0d, rinsing: 0x05, spinning: 0x0c, washing: 0x01 },
} as const;

// how long it's worth telling that it's done, its page always tells when it was
const FINISHED_TIME = 12 * epochs.hour;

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
  isFinished: boolean;
  isRunning: boolean;
  remainingMinutes?: number;
  stage?: Stage;
  stages: Stage[];
  state: 'offline' | 'off' | 'paused' | 'running' | 'selecting';
} => {
  const { $, isOn, isRunning, isSocketConnected } = appliance;

  const { value: isConnected } = useTypedEmitter(
    serialized(isSocketConnected.main),
  );
  const { value: isOnValue } = useTypedEmitter(serialized(isOn));
  const { value: isRunningValue } = useTypedEmitter(serialized(isRunning));
  const { value: runMode } = useTypedEmitter(
    serialized(appliance.runModeReadable),
  );
  const { value: stageNumber } = useTypedEmitter(serialized(appliance.stage));
  const { value: remaining } = useTypedEmitter(
    serialized(appliance.remainingMinutes),
  );

  const { value: finished } = useTypedEmitter(
    serialized(appliance.isFinished.lastSeen.main),
  );
  const now = useTimeIncrement(nextMinuteIncrement)?.getTime() ?? 0;

  const stages = getStages($);

  const state = (() => {
    if (isConnected === false) return 'offline';
    if (runMode === 'PAUSED') return 'paused';
    if (isRunningValue) return 'running';

    return isOnValue ? 'selecting' : 'off';
  })();

  return {
    isFinished: Boolean(
      state === 'off' && finished && now - finished < FINISHED_TIME,
    ),
    isRunning: state === 'running' || state === 'paused',
    remainingMinutes: typeof remaining === 'number' ? remaining : undefined,
    stage: stages.findLast(([, from]) => Number(stageNumber) >= from)?.[0],
    stages: stages.map(([name]) => name),
    state,
  };
};
