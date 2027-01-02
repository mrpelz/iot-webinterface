import { cardSizes, ControlCards } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { useDishwasher, useTrackedDoor } from '../../hooks/use-tracked.js';
import { TDishwasher, TTrackedDoor } from '../../objects.js';
import { DetailsButton } from './details-button.js';
import { CardItem } from './item.js';
import { getCardProps } from './props.js';

export const DishwasherCard: FunctionComponent<{ dishwasher: TDishwasher }> = ({
  dishwasher,
}) => {
  const { isRunning, label } = useDishwasher(dishwasher);

  return (
    <CardItem
      // for more than one state
      defaultSize="2x1"
      object={dishwasher}
      supportedSizes={cardSizes.binaryDisplay}
    >
      <ControlCards.State
        {...getCardProps(dishwasher)}
        active={isRunning}
        states={[label, label]}
      >
        <DetailsButton
          atTop
          object={dishwasher}
        />
      </ControlCards.State>
    </CardItem>
  );
};

export const TrackedDoorCard: FunctionComponent<{ door: TTrackedDoor }> = ({
  door,
}) => {
  const { isOpen = false, states } = useTrackedDoor(door);

  return (
    <CardItem
      // for how long it's open
      defaultSize="2x1"
      object={door}
      supportedSizes={cardSizes.binaryDisplay}
    >
      <ControlCards.State
        {...getCardProps(door)}
        active={isOpen}
        states={states}
      >
        <DetailsButton
          atTop
          object={door}
        />
      </ControlCards.State>
    </CardItem>
  );
};
