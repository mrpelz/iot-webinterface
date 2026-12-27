import { cardSizes, ControlCards } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { useBinarySensor, useMeasurement } from '../../hooks/use-sensor.js';
import { warningIcons } from '../../icons.js';
import { TBinarySensor, TNumericSensor, TOpenSensor } from '../../objects.js';
import { CardItem } from './item.js';
import { PageButton, WarningButton } from './page-button.js';
import { useCardProps } from './props.js';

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
      >
        {isTampered ? (
          <WarningButton
            i18nKey="tamperSwitch"
            icon={warningIcons.tampered}
            object={sensor}
          />
        ) : (
          <PageButton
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

  return (
    <CardItem
      object={sensor}
      supportedSizes={cardSizes.numericalDisplay}
    >
      <ControlCards.Value
        {...useCardProps(sensor)}
        data-outdated={isOutdated ? '' : undefined}
        value={label}
      >
        {isOutdated ? (
          <WarningButton
            i18nKey="outdated"
            icon={warningIcons.outdated}
            object={sensor}
          />
        ) : (
          <PageButton
            atTop
            object={sensor}
          />
        )}
      </ControlCards.Value>
    </CardItem>
  );
};
