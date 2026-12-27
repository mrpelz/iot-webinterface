import { useMemo } from 'preact/hooks';

import { serialized } from '../api.js';
import { defaultNumberFormat, measuredNumberFormats } from '../i18n/mapping.js';
import { TBinarySensor, TNumericSensor, TOpenSensor } from '../objects.js';
import {
  getLabel,
  getTranslationFallback,
  i18n$,
} from '../state/translation.js';
import { useTypedEmitter } from './use-api.js';

/** What is either the one or the other: its state, and in words. */
export const useBinarySensor = (
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  sensor: TBinarySensor | TOpenSensor,
): { isOn: boolean; states: readonly [on: string, off: string] } => {
  const { value } = useTypedEmitter(
    serialized('open' in sensor ? sensor.open.main : sensor.main),
  );

  const isUnknown = value === undefined || value === null;
  const isOpenSensor = 'open' in sensor || sensor.topic === 'open';

  return {
    isOn: value ?? false,
    states: useMemo(() => {
      if (isUnknown) return ['—', '—'];

      return isOpenSensor
        ? [getLabel('open'), getLabel('closed')]
        : [getLabel('yes'), getLabel('no')];
    }, [isOpenSensor, isUnknown]),
  };
};

/** A measured value with its unit, e.g. “21.50 °C”. */
export const useNumericSensor = (
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  sensor: TNumericSensor,
): string => {
  const { translationLanguage, translationLocale } = i18n$.value;
  const { value } = useTypedEmitter(serialized(sensor.main));

  const numberFormat = useMemo(
    () =>
      new Intl.NumberFormat(
        translationLocale || translationLanguage,
        measuredNumberFormats[sensor.$] ?? defaultNumberFormat,
      ),
    [sensor.$, translationLanguage, translationLocale],
  );

  if (value === undefined || value === null) return '—';

  const { unit } = sensor.main;

  // the unit stays on the same line
  return [
    numberFormat.format(value),
    unit ? getTranslationFallback(unit).value : [],
  ]
    .flat()
    .join(' ');
};
