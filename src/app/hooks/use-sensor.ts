import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { useMemo } from 'preact/hooks';

import { serialized } from '../api.js';
import {
  defaultNumberFormat,
  measuredNumberFormats,
  trendRanges,
} from '../i18n/mapping.js';
import { TBinarySensor, TNumericSensor, TOpenSensor } from '../objects.js';
import {
  getLabel,
  getTranslationFallback,
  i18n$,
} from '../state/translation.js';
import { useTypedEmitter } from './use-api.js';
import { useDateFromEpoch, useElapsedLabel } from './use-time-label.js';

/**
 * What is either the one or the other: its state, and in words. Doors and
 * windows also tell since when they are open, motion sensors how far away.
 */
export const useBinarySensor = (
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  sensor: TBinarySensor | TOpenSensor,
): {
  isOn: boolean;
  isTampered: boolean;
  states: readonly [on: string, off: string];
} => {
  const { open } = ensureKeys(sensor, 'open');
  const { main = open?.main, topic } = ensureKeys(sensor, 'main', 'topic');
  const { value } = useTypedEmitter(serialized(main));

  const { value: isTampered = false } = useTypedEmitter(
    serialized(open?.tamperSwitch.main),
  );
  const { value: lastChange } = useTypedEmitter(
    serialized(open?.lastChange.main),
  );
  const since = useDateFromEpoch(lastChange);
  const elapsed = useElapsedLabel(value ? since : undefined);

  const { distance } = ensureKeys(sensor, 'distance');
  const { value: distanceValue } = useTypedEmitter(serialized(distance?.main));

  const states = ((): [string, string] => {
    if (value === undefined || value === null) return ['—', '—'];

    if (open || topic === 'open') {
      return [
        [getLabel('open'), elapsed ?? []].flat().join(' · '),
        getLabel('closed'),
      ];
    }

    return [
      [getLabel('yes'), distanceValue || []].flat().join(' · '),
      getLabel('no'),
    ];
  })();

  return {
    isOn: value ?? false,
    isTampered: isTampered ?? false,
    states,
  };
};

type Measurement = Pick<TNumericSensor, 'main' | 'metricStaleness'>;

/**
 * A measured value with its unit, e.g. “21.50 °C”, and whether it is outdated:
 * then the sensor hasn't told anything for a while.
 */
export const useMeasurement = (
  { main, metricStaleness }: Measurement,
  kind = '',
): { isOutdated: boolean; label: string } => {
  const { translationLanguage, translationLocale } = i18n$.value;
  const { value } = useTypedEmitter(serialized(main));
  const { value: isOutdated = false } = useTypedEmitter(
    serialized(metricStaleness.main),
  );

  const numberFormat = useMemo(
    () =>
      new Intl.NumberFormat(
        translationLocale || translationLanguage,
        measuredNumberFormats[kind] ?? defaultNumberFormat,
      ),
    [kind, translationLanguage, translationLocale],
  );

  if (value === undefined || value === null) {
    return { isOutdated: false, label: '—' };
  }

  // the unit stays on the same line
  return {
    isOutdated,
    label: [
      numberFormat.format(value),
      main.unit ? getTranslationFallback(main.unit).value : [],
    ]
      .flat()
      .join(' '),
  };
};

/**
 * How a value changed within the last hour, e.g. “+0.35 °C”, and how steep an
 * arrow for that is (-90 to 90 degrees). Not known as long as a sensor told too
 * few values.
 */
export const useTrend = ({
  $,
  main,
  timeSeries: { linearRegression },
}: Pick<TNumericSensor, '$' | 'main' | 'timeSeries'>): {
  angle?: number;
  label?: string;
} => {
  const { translationLanguage, translationLocale } = i18n$.value;
  const { value } = useTypedEmitter(serialized(linearRegression?.change));

  if (typeof value !== 'number') return {};

  const range = trendRanges[$];
  const numberFormat = new Intl.NumberFormat(
    translationLocale || translationLanguage,
    {
      ...(measuredNumberFormats[$] ?? defaultNumberFormat),
      signDisplay: 'exceptZero',
    },
  );

  return {
    angle: range ? (Math.atan(value / range) * 180) / Math.PI : undefined,
    label: [
      numberFormat.format(value),
      main.unit ? getTranslationFallback(main.unit).value : [],
    ]
      .flat()
      .join(' '),
  };
};
