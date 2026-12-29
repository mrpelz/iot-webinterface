import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { Card, cardSizes, ControlCards } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import { useAppliance } from '../../hooks/use-appliance.js';
import { warningIcons } from '../../icons.js';
import { TAppliance } from '../../objects.js';
import { t } from '../../state/translation.js';
import { DetailsButton, WarningButton } from './details-button.js';
import { CardItem } from './item.js';
import { getCardProps } from './props.js';

/** A washer or dryer: while it runs, a wide card with its stages. */
export const ApplianceCard: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  appliance: TAppliance;
}> = ({ appliance }) => {
  const { isRunning, remainingMinutes, stage, stages, state } =
    useAppliance(appliance);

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

    return t(($) => $[state]);
  })();

  const hasWarning = isFilterDirty || isFilterPresent === false;

  // there is no room for more than a title above the stages
  const props = getCardProps(appliance, isRunning ? 1 : 2);

  return (
    <CardItem
      object={appliance}
      // its stages need the width
      supportedSizes={isRunning ? ['3x1'] : cardSizes.binaryDisplay}
    >
      <ControlCards.Stages
        {...props}
        active={isRunning}
        label={
          isRunning ? (
            <>
              {props.label} · {label}
            </>
          ) : (
            props.label
          )
        }
      >
        {isRunning ? (
          <Card.StageList value={stage}>
            {stages.map((name) => (
              <Card.Stage
                key={name}
                value={name}
              >
                {t(($) => $[name])}
              </Card.Stage>
            ))}
          </Card.StageList>
        ) : (
          <Card.Value>{label}</Card.Value>
        )}
        {hasWarning ? (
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
        <DetailsButton
          fill={!hasWarning}
          object={appliance}
        />
      </ControlCards.Stages>
    </CardItem>
  );
};
