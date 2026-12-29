import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import { useMeasurement, useTrend } from '../../hooks/use-sensor.js';
import { TNumericSensor } from '../../objects.js';
import { t } from '../../state/translation.js';
import { DetailItem, TimeItem } from '../items.js';
import { Stop } from '../stop.js';
import { History } from './history.js';

type Measurement = Pick<TNumericSensor, 'main' | 'metricStaleness'>;

const isMeasurement = (input: unknown): input is Measurement =>
  typeof input === 'object' &&
  input !== null &&
  'main' in input &&
  'metricStaleness' in input;

const MeasurementItem: FunctionComponent<{
  kind: string;
  measurement: Measurement;
  name: string;
}> = ({ kind, measurement, name }) => (
  <DetailItem technicalKey={name}>
    {useMeasurement(measurement, kind).label}
  </DetailItem>
);

export const NumericSensor: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  sensor: TNumericSensor;
}> = ({ sensor }) => {
  const {
    $: kind,
    main,
    metricStaleness,
    timeSeries: { mean, median },
  } = sensor;

  const { isOutdated, label } = useMeasurement(sensor, kind);
  const { label: trendLabel } = useTrend(sensor);

  // both are measured like the sensor itself, so are as old
  const { label: meanLabel } = useMeasurement(
    { ...mean, metricStaleness },
    kind,
  );
  const { label: medianLabel } = useMeasurement(
    { ...median, metricStaleness },
    kind,
  );

  // a value can be made from those of several sensors, or come with others
  const others = Object.entries(sensor).filter(([, value]) =>
    isMeasurement(value),
  );

  const { value } = useTypedEmitter(serialized(main));

  return (
    <>
      <Stop name="summary">
        <List.Root>
          <List.Section>
            <List.Group>
              <DetailItem i18nKey="value">{label}</DetailItem>
              {typeof value === 'number' ? (
                <DetailItem i18nKey="upToDate">
                  {t(($) => $[isOutdated ? 'no' : 'yes'])}
                </DetailItem>
              ) : null}
              <TimeItem
                i18nKey="lastChange"
                time={serialized(metricStaleness.lastChange.main)}
              />
              <TimeItem
                i18nKey="lastSeen"
                time={serialized(metricStaleness.lastSeen.main)}
              />
            </List.Group>
          </List.Section>
        </List.Root>
      </Stop>
      <List.Root>
        <List.Section>
          <List.Header prominence="nested">
            <List.Title>{t(($) => $.lastHour)}</List.Title>
          </List.Header>
          <List.Group>
            <History sensor={sensor} />
            <DetailItem i18nKey="change">{trendLabel}</DetailItem>
            <DetailItem i18nKey="mean">{meanLabel}</DetailItem>
            <DetailItem i18nKey="median">{medianLabel}</DetailItem>
          </List.Group>
        </List.Section>
        {others.length > 0 ? (
          <List.Section>
            <List.Header prominence="nested">
              <List.Title>{t(($) => $.measurements)}</List.Title>
            </List.Header>
            <List.Group>
              {others.map(([name, measurement]) => (
                <MeasurementItem
                  key={name}
                  kind={kind}
                  measurement={measurement as Measurement}
                  name={name}
                />
              ))}
            </List.Group>
          </List.Section>
        ) : null}
      </List.Root>
    </>
  );
};
