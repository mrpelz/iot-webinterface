import { cardSizes, ControlCards } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import { useOccupancy } from '../../hooks/use-occupancy.js';
import { sunIcons } from '../../icons.js';
import { TRoomTracking, TSun } from '../../objects.js';
import { getLabel } from '../../state/translation.js';
import { CardItem } from './item.js';
import { PageButton } from './page-button.js';
import { getCardProps } from './props.js';

export const OccupancyCard: FunctionComponent<{ tracking: TRoomTracking }> = ({
  tracking,
}) => {
  const { isOccupied = false, states } = useOccupancy(tracking);

  return (
    <CardItem
      object={tracking}
      supportedSizes={cardSizes.binaryDisplay}
    >
      <ControlCards.State
        {...getCardProps(tracking)}
        active={isOccupied}
        states={states}
      >
        <PageButton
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
        {...getCardProps(sun)}
        icon={sunIcons[phase]}
        value={isKnown ? `${getLabel(phase)} · ${Math.round(elevation)}°` : '—'}
      />
    </CardItem>
  );
};
