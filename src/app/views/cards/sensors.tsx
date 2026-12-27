import { cardSizes, ControlCards, Grid } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { useBinarySensor, useNumericSensor } from '../../hooks/use-sensor.js';
import { getCardIcon } from '../../icons.js';
import { TBinarySensor, TNumericSensor, TOpenSensor } from '../../objects.js';
import { getObjectName } from '../../state/title.js';
import { PageButton } from './page-button.js';

export const BinarySensorCard: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  sensor: TBinarySensor | TOpenSensor;
}> = ({ sensor }) => {
  const { isOn, states } = useBinarySensor(sensor);

  return (
    <Grid.Item supportedSizes={cardSizes.binaryDisplay}>
      <ControlCards.State
        {...getCardIcon(serialized(sensor))}
        active={isOn}
        label={getObjectName(sensor)}
        states={states}
      >
        <PageButton object={sensor} />
      </ControlCards.State>
    </Grid.Item>
  );
};

export const NumericSensorCard: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  sensor: TNumericSensor;
}> = ({ sensor }) => (
  <Grid.Item supportedSizes={cardSizes.numericalDisplay}>
    <ControlCards.Value
      {...getCardIcon(serialized(sensor))}
      label={getObjectName(sensor)}
      value={useNumericSensor(sensor)}
    />
  </Grid.Item>
);
