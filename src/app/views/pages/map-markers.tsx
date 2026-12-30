import { Stack, Symbol } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useState } from 'preact/hooks';

import { AnyObject, serialized } from '../../api.js';
import { getLightColor } from '../../colors.js';
import { useTypedEmitters } from '../../hooks/use-api.js';
import { EditingContext, notEditing } from '../../hooks/use-card-layout.js';
import { useObjectName } from '../../hooks/use-object-name.js';
import { buttonIcon, getCardIcon } from '../../icons.js';
import type { RoomName } from '../../state/navigation.js';
import { Cards, CardSection, ShownCardsContext } from '../cards/main.js';
import { Details } from '../details/main.js';
import { ObjectName } from '../key.js';
import { Layer } from '../layer.js';
import { Stop } from '../stop.js';
import { elements$, getSwitchState, PlacedElement } from './map-elements.js';
import { useLabel } from './map-labels.js';
import type { MapScene } from './map-scene.js';

// what is also shown from afar while it's on
const isSeenFromAfar = (object: object = {}) => {
  const { $, topic } = object as { $?: string; topic?: string };

  return topic === 'lighting' || $ === 'window';
};

/**
 * The same as its card opens. Only of a device, or of several things at the same
 * place, there are also cards.
 */
const ElementDetails: FunctionComponent<{ element: PlacedElement }> = ({
  element: { cards, things },
}) => {
  const [thing] = things.length === 1 ? things : [];
  const others = cards.filter((card) => card !== thing);

  return (
    <EditingContext.Provider value={notEditing}>
      <Stack spacing="xLarge">
        {others.length > 0 ? (
          <Stop value="cards">
            <Cards>
              <CardSection objects={others} />
            </Cards>
          </Stop>
        ) : null}
        {thing ? (
          <ShownCardsContext.Provider value={others}>
            <Details object={thing as AnyObject} />
          </ShownCardsContext.Provider>
        ) : null}
      </Stack>
    </EditingContext.Provider>
  );
};

const Marker: FunctionComponent<{
  element: PlacedElement;
  isInRoom: boolean;
  isOn: boolean;
  onOpenChange: (isOpen: boolean) => void;
  scene: MapScene;
}> = ({ element, isInRoom, isOn, onOpenChange, scene }) => {
  const { cards, place, things } = element;
  const [thing = {}] = things;
  const [card] = cards;

  const ref = useLabel<HTMLButtonElement>(scene, place);

  // a device of which there is nothing to be shown only has buttons
  const { emphasizedIcon, icon } = card
    ? getCardIcon(card)
    : { emphasizedIcon: undefined, icon: buttonIcon };

  const { $path, topic } = serialized(thing) as {
    $path?: PropertyKey[];
    topic?: string;
  };
  const tint =
    topic === 'lighting' ? getLightColor(String($path?.at(-1))) : undefined;

  return (
    <Layer
      title={
        <>
          <ObjectName object={thing} />
          {things.length > 1 ? ` +${things.length - 1}` : null}
        </>
      }
      trigger={
        <button
          ref={ref}
          aria-label={useObjectName(thing)}
          className="map-marker"
          data-on={isOn ? '' : undefined}
          data-small={isInRoom ? undefined : ''}
          style={{ backgroundColor: isOn ? tint : undefined }}
          type="button"
        >
          <Symbol icon={(isOn && emphasizedIcon) || icon} />
        </button>
      }
      onOpenChange={onOpenChange}
    >
      <ElementDetails element={element} />
    </Layer>
  );
};

const ElementMarker: FunctionComponent<{
  element: PlacedElement;
  isInRoom: boolean;
  scene: MapScene;
}> = (props) => {
  const { element, isInRoom } = props;
  const { cards } = element;
  const [isOpen, setOpen] = useState(false);

  const isOn = useTypedEmitters(
    cards.map((card) => getSwitchState(card)),
  ).includes(true);
  // also after it was switched off in its details
  const isShown = isOpen || isInRoom || (isOn && isSeenFromAfar(cards[0]));

  return isShown ? (
    <Marker
      {...props}
      isOn={isOn}
      onOpenChange={setOpen}
    />
  ) : null;
};

/** All things in the selected room, and what is on everywhere else. */
export const Markers: FunctionComponent<{
  room?: RoomName;
  scene: MapScene;
}> = ({ room, scene }) => (
  <>
    {elements$.value.map((element) => (
      <ElementMarker
        key={element.key}
        element={element}
        isInRoom={element.room === room}
        scene={scene}
      />
    ))}
  </>
);
