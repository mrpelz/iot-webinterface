import { Symbol } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useEffect, useRef } from 'preact/hooks';

import { serialized } from '../../api.js';
import { getLightColor } from '../../colors.js';
import { useTypedEmitters } from '../../hooks/use-api.js';
import { useObjectName } from '../../hooks/use-object-name.js';
import { buttonIcon, getCardIcon } from '../../icons.js';
import { select } from '../../state/map.js';
import type { RoomName } from '../../state/navigation.js';
import { elements$, getSwitchState, PlacedElement } from './map-elements.js';
import type { MapScene } from './map-scene.js';

// what is also shown from afar while it's on
const isSeenFromAfar = (object?: object) => {
  const { $, topic } = (object ?? {}) as { $?: string; topic?: string };

  return topic === 'lighting' || $ === 'window';
};

const Marker: FunctionComponent<{
  element: PlacedElement;
  isInRoom: boolean;
  isOn: boolean;
  isSelected: boolean;
  scene: MapScene;
}> = ({ element, isInRoom, isOn, isSelected, scene }) => {
  const { cards, key, place, room, things } = element;
  const [thing = {}] = things;
  const [card] = cards;

  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const { current: label } = ref;

    return label ? scene.addLabel(label, place) : undefined;
  }, [place, scene]);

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
    <button
      ref={ref}
      aria-label={useObjectName(thing)}
      aria-pressed={isSelected}
      className="map-marker"
      data-on={isOn ? '' : undefined}
      data-small={isInRoom ? undefined : ''}
      style={{ backgroundColor: isOn ? tint : undefined }}
      type="button"
      onClick={() => select({ key, room })}
    >
      <Symbol icon={(isOn && emphasizedIcon) || icon} />
    </button>
  );
};

const ElementMarker: FunctionComponent<{
  element: PlacedElement;
  isInRoom: boolean;
  isSelected: boolean;
  scene: MapScene;
}> = (props) => {
  const { element, isInRoom } = props;
  const { cards } = element;

  const isOn = useTypedEmitters(
    cards.map((card) => getSwitchState(card)),
  ).includes(true);
  const isShown = isInRoom || (isOn && isSeenFromAfar(cards[0]));

  return isShown ? (
    <Marker
      {...props}
      isOn={isOn}
    />
  ) : null;
};

/** All things in the selected room, and what is on everywhere else. */
export const Markers: FunctionComponent<{
  room?: RoomName;
  scene: MapScene;
  selected?: string;
}> = ({ room, scene, selected }) => (
  <div className="map-markers">
    {elements$.value.map((element) => (
      <ElementMarker
        key={element.key}
        element={element}
        isInRoom={element.room === room}
        isSelected={element.key === selected}
        scene={scene}
      />
    ))}
  </div>
);
