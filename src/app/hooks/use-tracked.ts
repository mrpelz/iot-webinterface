import { serialized } from '../api.js';
import { TDishwasher, TTrackedDoor } from '../objects.js';
import { getStateName, t } from '../state/translation.js';
import { useTypedEmitter } from './use-api.js';
import { useDateFromEpoch, useElapsedLabel } from './use-time-label.js';

/** Whether a door or window is open, as far as a camera can tell. */
export const useTrackedDoor = ({
  since,
  state,
}: TTrackedDoor): {
  isOpen: boolean | undefined;
  states: readonly [open: string, closed: string];
} => {
  const { value } = useTypedEmitter(serialized(state));
  const { value: sinceValue } = useTypedEmitter(serialized(since));

  const isOpen = value ?? undefined;
  const elapsed = useElapsedLabel(
    useDateFromEpoch(isOpen ? sinceValue : undefined),
  );

  return {
    isOpen,
    states:
      isOpen === undefined
        ? ['—', '—']
        : [
            [t(($) => $.open), elapsed ?? []].flat().join(' · '),
            t(($) => $.closed),
          ],
  };
};

/**
 * What a camera sees of the dishwasher: whether it runs, what the sign on it
 * says about the dishes, and its door unless that's closed.
 */
export const useDishwasher = ({
  door,
  running,
  sign,
}: TDishwasher): {
  /** It can be emptied. */
  isFinished: boolean;
  isRunning: boolean;
  label: string;
} => {
  const { value: doorState } = useTypedEmitter(serialized(door.state));
  const { value: runningState } = useTypedEmitter(serialized(running.state));
  const { value: signState } = useTypedEmitter(serialized(sign.state));

  const isRunning = runningState === 'on';

  const states = [
    isRunning ? 'running' : runningState,
    signState,
    doorState === 'closed' ? undefined : doorState,
  ].flatMap((state) => state ?? []);

  return {
    isFinished: signState === 'clean' && !isRunning,
    isRunning,
    label: states.map((state) => getStateName(state)).join(' · ') || '—',
  };
};
