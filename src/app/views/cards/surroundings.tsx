import { cardSizes, ControlCards } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import { useOccupancy } from '../../hooks/use-occupancy.js';
import { sunIcons } from '../../icons.js';
import { TRoomTracking, TSun } from '../../objects.js';
import { t } from '../../state/translation.js';
import { DetailsButton, openDetails } from './details-button.js';
import { CardItem } from './item.js';
import { useCardProps } from './props.js';

export const OccupancyCard: FunctionComponent<{ tracking: TRoomTracking }> = ({
  tracking,
}) => {
  const { isOccupied = false, states } = useOccupancy(tracking);

  return (
    <CardItem
      // for more than one name
      defaultSize="2x1"
      object={tracking}
      supportedSizes={cardSizes.binaryDisplay}
    >
      <ControlCards.State
        {...useCardProps(tracking)}
        data-opens-details
        active={isOccupied}
        states={states}
        onClick={openDetails}
      >
        <DetailsButton
          atTop
          object={tracking}
        />
      </ControlCards.State>
    </CardItem>
  );
};

export const SunCard: FunctionComponent<{ sun: TSun }> = ({ sun }) => {
  const { value: elevation } = useTypedEmitter(serialized(sun.main));
  const { value: isDay } = useTypedEmitter(serialized(sun.isDay));
  const { value: isCivil } = useTypedEmitter(serialized(sun.isCivilTwilight));
  const { value: isNautical } = useTypedEmitter(
    serialized(sun.isNauticalTwilight),
  );
  const { value: isAstronomical } = useTypedEmitter(
    serialized(sun.isAstronomicalTwilight),
  );

  const phase = (() => {
    if (isDay) return 'day';
    if (isCivil) return 'civilTwilight';
    if (isNautical) return 'nauticalTwilight';
    if (isAstronomical) return 'astronomicalTwilight';

    return 'night';
  })();

  const isKnown = typeof elevation === 'number';

  return (
    <CardItem
      defaultSize="2x1"
      object={sun}
      supportedSizes={cardSizes.numericalDisplay}
    >
      <ControlCards.Value
        {...useCardProps(sun)}
        icon={sunIcons[phase]}
        value={
          isKnown ? `${t(($) => $[phase])} · ${Math.round(elevation)}°` : '—'
        }
      />
    </CardItem>
  );
};
