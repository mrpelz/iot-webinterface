import { cardSizes, ControlCards, Grid } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { useBinarySensor, useMeasurement } from '../../hooks/use-sensor.js';
import { warningIcons } from '../../icons.js';
import { TBinarySensor, TNumericSensor, TOpenSensor } from '../../objects.js';
import { PageButton, WarningButton } from './page-button.js';
import { getCardProps } from './props.js';

export const BinarySensorCard: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  sensor: TBinarySensor | TOpenSensor;
}> = ({ sensor }) => {
  const { isOn, isTampered, states } = useBinarySensor(sensor);

  return (
    <Grid.Item supportedSizes={cardSizes.binaryDisplay}>
      <ControlCards.State
        {...getCardProps(sensor)}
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
    </Grid.Item>
  );
};

export const NumericSensorCard: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  sensor: TNumericSensor;
}> = ({ sensor }) => {
  const { isOutdated, label } = useMeasurement(sensor, sensor.$);

  return (
    <Grid.Item supportedSizes={cardSizes.numericalDisplay}>
      <ControlCards.Value
        {...getCardProps(sensor)}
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
    </Grid.Item>
  );
};
