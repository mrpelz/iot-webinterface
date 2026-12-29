import './map-island.css';

import { sfChevronForward } from '@bradleyhodges/sfsymbols/sfChevronForward';
import { sfViewfinder } from '@bradleyhodges/sfsymbols/sfViewfinder';
import { sfXmark } from '@bradleyhodges/sfsymbols/sfXmark';
import {
  Button,
  Island,
  Symbol,
  SymbolIcon,
  Toolbar,
  useAnchorSize,
  Viewport,
} from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useEffect, useState } from 'preact/hooks';

import { EditingContext, notEditing } from '../../hooks/use-card-layout.js';
import { TextKey } from '../../i18n/main.js';
import {
  isTurned$,
  selectedRoom$,
  selectRoom,
  setTurned,
} from '../../state/map.js';
import { building$, RoomName, rooms$, root$ } from '../../state/navigation.js';
import { pushRoute } from '../../state/stacks.js';
import { getName, t } from '../../state/translation.js';
import { Cards, CardSection } from '../cards/main.js';

const BarButton: FunctionComponent<{
  i18nKey: TextKey;
  icon: SymbolIcon;
  onClick: () => void;
}> = ({ i18nKey, icon, onClick }) => (
  <Toolbar.Button
    aria-label={t(($) => $[i18nKey])}
    shape="circle"
    onClick={onClick}
  >
    <Button.Icon>
      <Symbol icon={icon} />
    </Button.Icon>
  </Toolbar.Button>
);

const isObject = (object: unknown): object is object => Boolean(object);

/** The most important about the home, or one of its rooms. */
const getOverview = (name?: RoomName): object[] => {
  const { allLights, allWindows } = root$.value ?? {};
  const { entryDoor, floorplanTracker } = building$.value ?? {};

  if (!name) {
    return [floorplanTracker?.home, allLights, allWindows, entryDoor].filter(
      (object) => isObject(object),
    );
  }

  const room = (rooms$.value?.find(({ $ }) => $ === name) ?? {}) as Partial<
    Record<string, object>
  >;

  return [
    room.tracking,
    room.allLights ?? room.ceilingLight,
    room.temperature,
    room.allWindows ?? room.window,
  ].filter((object) => isObject(object));
};

/** The way back to all of the map: above the island, if that takes the width. */
const ResetAccessory: FunctionComponent = () => (
  <Island.Accessory>
    <Button.Root
      aria-label={t(($) => $.resetView)}
      shape="circle"
      variant="glass"
      onClick={() => setTurned(false)}
    >
      <Button.Icon>
        <Symbol icon={sfViewfinder} />
      </Button.Icon>
    </Button.Root>
  </Island.Accessory>
);

/** The same in the corner of the page, if the island is at its other side. */
const ResetToolbar: FunctionComponent = () => (
  <Viewport.BlockEnd
    className="map-toolbar"
    edgeEffect="none"
  >
    <Toolbar.Root>
      <Toolbar.Leading>
        <BarButton
          i18nKey="resetView"
          icon={sfViewfinder}
          onClick={() => setTurned(false)}
        />
      </Toolbar.Leading>
    </Toolbar.Root>
  </Viewport.BlockEnd>
);

/**
 * Tells the most important about what is seen on the map: at the bottom, or at
 * the side where there is enough room.
 */
export const MapIsland: FunctionComponent = () => {
  const { value: isTurned } = isTurned$;
  const { value: room } = selectedRoom$;

  // there is only room taken at the side if there is enough of it
  const isAtSide = useAnchorSize('inline-end') > 0;

  // something else is to be seen at once
  const [stop, setStop] = useState('cards');
  useEffect(() => setStop('cards'), [room]);

  return (
    <>
      {isTurned && isAtSide ? <ResetToolbar /> : null}
      <Viewport.BlockEnd edgeEffect="none">
        <Island.Root
          side="inline-end"
          snapPoint={stop}
          onSnapPointChange={setStop}
        >
          <Island.Header>
            <Island.Grabber />
            {/* down to that, to see all of the map */}
            <Island.SnapGroup value="sliver" />
            <Toolbar.Root placement="block-start">
              <Toolbar.Leading>
                <BarButton
                  i18nKey="details"
                  icon={sfChevronForward}
                  onClick={() => pushRoute(room ?? 'global')}
                />
              </Toolbar.Leading>
              <Toolbar.Title>{getName(room ?? 'home')}</Toolbar.Title>
              <Toolbar.Trailing>
                {room ? (
                  <BarButton
                    i18nKey="close"
                    icon={sfXmark}
                    onClick={() => selectRoom()}
                  />
                ) : null}
              </Toolbar.Trailing>
            </Toolbar.Root>
          </Island.Header>
          {isTurned && !isAtSide ? <ResetAccessory /> : null}
          <Island.Content>
            <Viewport.Padding edge="block-start" />
            <Island.SnapGroup value="header" />
            <EditingContext.Provider value={notEditing}>
              <Island.SnapGroup value="cards">
                <Cards>
                  <CardSection
                    key={room}
                    objects={getOverview(room)}
                  />
                </Cards>
                <Viewport.Padding edge="block-end" />
              </Island.SnapGroup>
            </EditingContext.Provider>
          </Island.Content>
        </Island.Root>
      </Viewport.BlockEnd>
    </>
  );
};
