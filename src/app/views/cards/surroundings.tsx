import { cardSizes, ControlCards } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { useOccupancy } from '../../hooks/use-occupancy.js';
import { useSun } from '../../hooks/use-sun.js';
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
  const { elevation, phase } = useSun(sun);
  const isKnown = typeof elevation === 'number';

  return (
    <CardItem
      defaultSize="2x1"
      object={sun}
      supportedSizes={cardSizes.numericalDisplay}
    >
      <ControlCards.Value
        {...useCardProps(sun)}
        data-opens-details
        icon={sunIcons[phase]}
        value={
          isKnown ? `${t(($) => $[phase])} · ${Math.round(elevation)}°` : '—'
        }
        onClick={openDetails}
      >
        <DetailsButton
          atTop
          object={sun}
        />
      </ControlCards.Value>
    </CardItem>
  );
};
