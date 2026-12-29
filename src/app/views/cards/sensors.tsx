import { Card, cardSizes, ControlCards, Symbol } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import {
  useBinarySensor,
  useMeasurement,
  useTrend,
} from '../../hooks/use-sensor.js';
import { warningIcons } from '../../icons.js';
import { TBinarySensor, TNumericSensor, TOpenSensor } from '../../objects.js';
import { DetailsButton, openDetails, WarningButton } from './details-button.js';
import { CardItem } from './item.js';
import { useCardProps } from './props.js';

// their values are too long for a small card, as soon as there is a trend
const WIDE_KINDS: string[] = ['humidity', 'pressure'];

export const BinarySensorCard: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  sensor: TBinarySensor | TOpenSensor;
}> = ({ sensor }) => {
  const { isOn, isTampered, states } = useBinarySensor(sensor);

  return (
    <CardItem
      object={sensor}
      supportedSizes={cardSizes.binaryDisplay}
    >
      <ControlCards.State
        {...useCardProps(sensor)}
        active={isOn}
        states={states}
        onClick={openDetails}
      >
        {isTampered ? (
          <WarningButton
            i18nKey="tampered"
            icon={warningIcons.tampered}
            object={sensor}
          />
        ) : (
          <DetailsButton
            atTop
            object={sensor}
          />
        )}
      </ControlCards.State>
    </CardItem>
  );
};

export const NumericSensorCard: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  sensor: TNumericSensor;
}> = ({ sensor }) => {
  const { isOutdated, label } = useMeasurement(sensor, sensor.$);
  const { angle } = useTrend(sensor);
  const { className, icon, label: name } = useCardProps(sensor);

  return (
    <CardItem
      defaultSize={WIDE_KINDS.includes(sensor.$) ? '2x1' : '1x1'}
      object={sensor}
      supportedSizes={cardSizes.numericalDisplay}
    >
      {/* `ControlCards.Value` can't be told that it's outdated */}
      <Card.Root
        className={className}
        onClick={openDetails}
      >
        <Card.Symbol>
          <Symbol
            box="square"
            icon={icon}
          />
        </Card.Symbol>
        <Card.Title>{name}</Card.Title>
        <Card.Value outdated={isOutdated}>
          {label}
          {isOutdated || angle === undefined ? null : (
            <Card.Trend angle={angle} />
          )}
        </Card.Value>
        {isOutdated ? (
          <WarningButton
            i18nKey="outdated"
            icon={warningIcons.outdated}
            object={sensor}
          />
        ) : (
          <DetailsButton
            atTop
            object={sensor}
          />
        )}
      </Card.Root>
    </CardItem>
  );
};
