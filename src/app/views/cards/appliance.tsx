import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { epochs } from '@mrpelz/modifiable-date';
import { Card, cardSizes, ControlCards } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import { useAppliance } from '../../hooks/use-appliance.js';
import {
  nextMinuteIncrement,
  useTimeIncrement,
} from '../../hooks/use-time-label.js';
import { warningIcons } from '../../icons.js';
import { TAppliance } from '../../objects.js';
import { getLabel } from '../../state/translation.js';
import { DetailsButton, WarningButton } from './details-button.js';
import { CardItem } from './item.js';
import { useCardProps } from './props.js';

// how long it's worth telling that it's done, its page always tells when it was
const FINISHED_TIME = 12 * epochs.hour;

/** A washer or dryer: while it runs, a wide card with its stages. */
export const ApplianceCard: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  appliance: TAppliance;
}> = ({ appliance }) => {
  const { isRunning, remainingMinutes, stage, stages, state } =
    useAppliance(appliance);

  const { value: finished } = useTypedEmitter(
    serialized(appliance.isFinished.lastSeen.main),
  );
  const now = useTimeIncrement(nextMinuteIncrement)?.getTime() ?? 0;
  const isFinished = Boolean(finished && now - finished < FINISHED_TIME);

  // only the dryer has a filter
  const { isBottomFilterNeedsCleaning, isBottomFilterPresent } = ensureKeys(
    appliance,
    'isBottomFilterNeedsCleaning',
    'isBottomFilterPresent',
  );
  const { value: isFilterDirty } = useTypedEmitter(
    serialized(isBottomFilterNeedsCleaning),
  );
  const { value: isFilterPresent } = useTypedEmitter(
    serialized(isBottomFilterPresent),
  );

  const label = (() => {
    if (state === 'running' && remainingMinutes) {
      return `${remainingMinutes} min`;
    }

    return getLabel(state === 'off' && isFinished ? 'finished' : state);
  })();

  // there is no room for more than a title above the stages
  const props = useCardProps(appliance);

  return (
    <CardItem
      object={appliance}
      // its stages need the width
      supportedSizes={isRunning ? ['3x1'] : cardSizes.binaryDisplay}
    >
      <ControlCards.Stages
        {...props}
        active={isRunning}
        label={isRunning ? `${props.label} · ${label}` : props.label}
      >
        {isRunning ? (
          <Card.StageList value={stage}>
            {stages.map((name) => (
              <Card.Stage
                key={name}
                value={name}
              >
                {getLabel(name)}
              </Card.Stage>
            ))}
          </Card.StageList>
        ) : (
          <Card.Value>{label}</Card.Value>
        )}
        {isFilterDirty || isFilterPresent === false ? (
          <WarningButton
            icon={warningIcons.maintenance}
            object={appliance}
            i18nKey={
              isFilterDirty
                ? 'isBottomFilterNeedsCleaning'
                : 'isBottomFilterMissing'
            }
          />
        ) : null}
        <DetailsButton object={appliance} />
      </ControlCards.Stages>
    </CardItem>
  );
};
