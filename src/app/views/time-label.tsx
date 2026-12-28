import { Tooltip } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import {
  useAbsoluteTimeLabel,
  useDateFromEpoch,
  useTimeLabel,
} from '../hooks/use-time-label.js';

/** When something was, in a few words. Pointed at, it tells exactly when. */
export const TimeLabel: FunctionComponent<{
  options?: Intl.RelativeTimeFormatOptions;
  time?: number | null;
}> = ({ options, time }) => {
  const date = useDateFromEpoch(time ?? undefined);
  const label = useTimeLabel(date, undefined, options);
  const absoluteLabel = useAbsoluteTimeLabel(date);

  if (!label) return <>—</>;
  if (label === absoluteLabel) return <>{label}</>;

  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={<span className="time-label" />}>
        {label}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner>
          <Tooltip.Popup>{absoluteLabel}</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
};
