import { cardSizes, ControlCards } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import {
  useCameras,
  useHome,
  useTrackedPerson,
} from '../../hooks/use-tracker.js';
import {
  TTrackedCameras,
  TTrackedHome,
  TTrackedPerson,
} from '../../objects.js';
import { DetailsButton, openDetails } from './details-button.js';
import { CardItem } from './item.js';
import { useCardProps } from './props.js';

const TrackerCard: FunctionComponent<{
  isActive?: boolean;
  isWide?: boolean;
  object: object;
  states: readonly [on: string, off: string];
}> = ({ isActive = false, isWide = false, object, states }) => (
  <CardItem
    defaultSize={isWide ? '2x1' : '1x1'}
    object={object}
    supportedSizes={cardSizes.binaryDisplay}
  >
    <ControlCards.State
      {...useCardProps(object)}
      data-opens-details
      active={isActive}
      states={states}
      onClick={openDetails}
    >
      <DetailsButton
        atTop
        object={object}
      />
    </ControlCards.State>
  </CardItem>
);

export const HomeCard: FunctionComponent<{ home: TTrackedHome }> = ({
  home,
}) => {
  const { isOccupied, states } = useHome(home);

  return (
    <TrackerCard
      // for more than one name
      isWide
      isActive={isOccupied}
      object={home}
      states={states}
    />
  );
};

export const PersonCard: FunctionComponent<{ person: TTrackedPerson }> = ({
  person,
}) => {
  const { isHome, states } = useTrackedPerson(person);

  return (
    <TrackerCard
      isActive={isHome}
      object={person}
      states={states}
    />
  );
};

export const CamerasCard: FunctionComponent<{ cameras: TTrackedCameras }> = ({
  cameras,
}) => {
  const { isWatching, states } = useCameras(cameras);

  return (
    <TrackerCard
      isActive={isWatching}
      object={cameras}
      states={states}
    />
  );
};
