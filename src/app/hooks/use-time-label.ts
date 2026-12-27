import { useEffect, useMemo, useState } from 'preact/hooks';

import { getTranslation, i18n$ } from '../state/translation.js';
import { flags$ } from '../util/flags.js';
import { useIsShown } from './use-route.js';

const units = [
  'second',
  'minute',
  'hour',
  'day',
  'week',
  'month',
  'year',
] as const;

type Unit = (typeof units)[number];

const epochs = (() => {
  const second = 1000;
  const minute = 60 * second;
  const hour = 60 * minute;
  const day = 24 * hour;
  const week = 7 * day;
  const month = 30 * day;
  const year = 365 * day;

  return {
    day,
    hour,
    minute,
    month,
    second,
    week,
    year,
  };
})();

export const msToNextSecond = (increaseSeconds: number): number => {
  const next = new Date();
  next.setSeconds(next.getSeconds() + increaseSeconds, 0);

  return next.getTime() - Date.now();
};

export const msToNextMinute = (increaseMinute: number): number => {
  const next = new Date();
  next.setMinutes(next.getMinutes() + increaseMinute, 0, 0);

  return next.getTime() - Date.now();
};

export const msToNextDay = (increaseDays: number): number => {
  const next = new Date();
  next.setHours(0, 0, 0, 0);
  next.setDate(next.getDate() + increaseDays);

  return next.getTime() - Date.now();
};

/**
 * For bars of what is updated each second: where it is with the next update.
 * They move there in the meantime (see `.smooth-progress`), so don't jump.
 */
export const nextSecond = (remaining: number): number =>
  Math.max(0, remaining - epochs.second);

export const nextSecondIncrement = (): number => msToNextSecond(1);
export const nextMinuteIncrement = (): number => msToNextMinute(1);
export const nextDayIncrement = (): number => msToNextDay(1);

export const useTimeIncrement = (
  incrementCb?: () => number,
): Date | undefined => {
  const [compareDate, setCompareDate] = useState(() => new Date());
  const isShown = useIsShown();

  useEffect(() => {
    if (!incrementCb || !isShown) return undefined;

    let timeout: ReturnType<typeof setTimeout>;
    const update = () => {
      setCompareDate(new Date());
      timeout = setTimeout(update, incrementCb());
    };

    update();

    return () => clearTimeout(timeout);
  }, [incrementCb, isShown]);

  return incrementCb ? compareDate : undefined;
};

// the largest unit a duration has at least one of
const getUnit = (duration: number): Unit =>
  units.findLast((unit) => duration >= epochs[unit]) ?? 'second';

/** How long something lasts since, e.g. “12m”. */
export const useElapsedLabel = (since?: Date): string | undefined => {
  const {
    value: { translationLanguage, translationLocale },
  } = i18n$;
  const now = useTimeIncrement(since ? nextSecondIncrement : undefined);

  return useMemo(() => {
    if (!since || !now) return undefined;

    const elapsed = Math.max(0, now.getTime() - since.getTime());
    const unit = getUnit(elapsed);

    return new Intl.NumberFormat(translationLocale || translationLanguage, {
      style: 'unit',
      unit,
      unitDisplay: 'narrow',
    }).format(Math.floor(elapsed / epochs[unit]));
  }, [now, since, translationLanguage, translationLocale]);
};

const nowLabel$ = getTranslation('now');

export const useRelativeTimeLabel = (
  date?: Date,
  nowSpan = 4000,
  options?: Intl.RelativeTimeFormatOptions,
): string | undefined => {
  const {
    value: { translationLanguage, translationLocale },
  } = i18n$;
  const effectiveLocale = useMemo(
    () => translationLocale || translationLanguage,
    [translationLanguage, translationLocale],
  );

  const relativeTimeFormat = useMemo(
    () => new Intl.RelativeTimeFormat(effectiveLocale, options),
    [effectiveLocale, options],
  );

  const nowLabel = nowLabel$.value;

  const compareDate = useTimeIncrement(date ? nextSecondIncrement : undefined);

  return useMemo(() => {
    if (!date || !compareDate) return undefined;

    const diff = date.getTime() - compareDate.getTime();
    if (Number.isNaN(diff)) return undefined;

    const delta = Math.abs(diff);

    if (delta <= nowSpan) return nowLabel;

    const matchingUnit = getUnit(delta);

    const value = Math.round(diff / epochs[matchingUnit]);

    return relativeTimeFormat.format(
      matchingUnit === 'second' && !value ? 1 : value,
      matchingUnit,
    );
  }, [compareDate, date, nowLabel, nowSpan, relativeTimeFormat]);
};

export const useAbsoluteTimeLabel = (date?: Date): string | undefined => {
  const {
    value: { translationLanguage, translationLocale },
  } = i18n$;
  const effectiveLocale = useMemo(
    () => translationLocale || translationLanguage,
    [translationLanguage, translationLocale],
  );

  const nextDay = useTimeIncrement(date ? nextDayIncrement : undefined);

  return useMemo(() => {
    if (!date || !nextDay) return undefined;

    const isSameDay =
      date.getDate() === nextDay.getDate() &&
      date.getMonth() === nextDay.getMonth() &&
      date.getFullYear() === nextDay.getFullYear();

    const timeString = date.toLocaleTimeString(effectiveLocale);

    return isSameDay
      ? timeString
      : `${date.toLocaleDateString(effectiveLocale, {
          dateStyle: 'medium',
        })}, ${timeString}`;
  }, [date, effectiveLocale, nextDay]);
};

export const useTimeLabel = (
  date?: Date,
  nowSpan?: number,
  options?: Intl.RelativeTimeFormatOptions,
): string | undefined => {
  const absoluteTimes = flags$.absoluteTimes.value;

  const relativeLabel = useRelativeTimeLabel(
    absoluteTimes ? undefined : date,
    nowSpan,
    options,
  );
  const absoluteLabel = useAbsoluteTimeLabel(absoluteTimes ? date : undefined);

  return absoluteTimes ? absoluteLabel : relativeLabel;
};

// `short`: “1 hr, 30 min”, `digital`: “1:30:00”
export const useDurationLabel = (
  duration: number,
  style: 'digital' | 'short' = 'short',
): string => {
  const {
    value: { translationLanguage, translationLocale },
  } = i18n$;
  const effectiveLocale = translationLocale || translationLanguage;

  const durationFormat = useMemo(
    () =>
      new Intl.DurationFormat(effectiveLocale, {
        hoursDisplay: 'auto',
        style,
      }),
    [effectiveLocale, style],
  );

  const seconds = Math.ceil(duration / epochs.second);

  return durationFormat.format({
    hours: Math.floor(seconds / 3600),
    minutes: Math.floor((seconds % 3600) / 60),
    seconds: seconds % 60,
  });
};

export const useDateFromEpoch = (input?: number): Date | undefined =>
  useMemo(
    () => (input === undefined || input === null ? undefined : new Date(input)),
    [input],
  );
