import { cardSizes, ControlCards, Grid } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { useBinarySensor, useNumericSensor } from '../../hooks/use-sensor.js';
import { TBinarySensor, TNumericSensor, TOpenSensor } from '../../objects.js';
import { PageButton } from './page-button.js';
import { getCardProps } from './props.js';

export const BinarySensorCard: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  sensor: TBinarySensor | TOpenSensor;
}> = ({ sensor }) => {
  const { isOn, states } = useBinarySensor(sensor);

  return (
    <Grid.Item supportedSizes={cardSizes.binaryDisplay}>
      <ControlCards.State
        {...getCardProps(sensor)}
        active={isOn}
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
      {...getCardProps(sensor)}
      value={useNumericSensor(sensor)}
    />
  </Grid.Item>
);
