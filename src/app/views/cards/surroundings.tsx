import { cardSizes, ControlCards } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { useOccupancy } from '../../hooks/use-occupancy.js';
import { useSun } from '../../hooks/use-sun.js';
import { sunIcons } from '../../icons.js';
import { TAreaTracking, TRoomTracking, TSun } from '../../objects.js';
import { t } from '../../state/translation.js';
import { DetailsButton } from './details-button.js';
import { CardItem } from './item.js';
import { getCardProps } from './props.js';

export const OccupancyCard: FunctionComponent<{
  tracking: TAreaTracking | TRoomTracking;
}> = ({ tracking }) => {
  const { isOccupied = false, states } = useOccupancy(tracking);

  return (
    <CardItem
      // for more than one name, which is rare in a part of a room
      defaultSize={tracking.$ === 'trackedRoom' ? '2x1' : '1x1'}
      object={tracking}
      supportedSizes={cardSizes.binaryDisplay}
    >
      <ControlCards.State
        {...getCardProps(tracking)}
        active={isOccupied}
        states={states}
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
        {...getCardProps(sun)}
        icon={sunIcons[phase]}
        value={
          isKnown ? `${t(($) => $[phase])} · ${Math.round(elevation)}°` : '—'
        }
      >
        <DetailsButton
          atTop
          object={sun}
        />
      </ControlCards.Value>
    </CardItem>
  );
};
