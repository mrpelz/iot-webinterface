import { sfChevronForward } from '@bradleyhodges/sfsymbols/sfChevronForward';
import { sfViewfinder } from '@bradleyhodges/sfsymbols/sfViewfinder';
import { sfXmark } from '@bradleyhodges/sfsymbols/sfXmark';
import {
  Button,
  Island,
  Symbol,
  SymbolIcon,
  Toolbar,
  Viewport,
} from '@mrpelz/uikit-ish';
import { ComponentChildren, FunctionComponent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';

import { EditingContext, notEditing } from '../../hooks/use-card-layout.js';
import { useWidth } from '../../hooks/use-width.js';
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
import { Readable } from '../readable.js';
import { Stop, StopContext } from '../stop.js';

/** With its distance to the edge, where it's a panel at the side. */
export const ISLAND_WIDTH = 385;

/** Whether there is hardly any map left next to it, so it's at the bottom. */
export const isTooNarrow = (width: number): boolean => width < 2 * ISLAND_WIDTH;

const HeaderButton: FunctionComponent<{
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

const createIslandStop = (name: string, children: ComponentChildren) => (
  <Island.SnapGroup
    className="stop"
    value={name}
  >
    {children}
  </Island.SnapGroup>
);

/**
 * Tells the most important about what is seen on the map: at the bottom, or at
 * the side where there is enough room.
 */
export const MapIsland: FunctionComponent = () => {
  const { value: room } = selectedRoom$;
  const ref = useRef<HTMLDivElement>(null);
  const isBelow = isTooNarrow(useWidth(ref));

  // something else is to be seen at once
  const [stop, setStop] = useState('cards');
  useEffect(() => setStop('cards'), [room]);

  return (
    <Viewport.BlockEnd
      ref={ref}
      edgeEffect="none"
    >
      <Island.Root
        compact={isBelow}
        snapPoint={stop}
        onSnapPointChange={setStop}
      >
        <Island.Header
          // with a mouse, it does by itself
          onPointerUp={({ pointerType, target }) => {
            const isButton = (target as Element).closest('button');
            if (pointerType !== 'touch' || isButton) return;

            setStop(stop === 'cards' ? 'sliver' : 'cards');
          }}
        >
          <Island.Grabber />
          {/* down to that, to see all of the map */}
          <Island.SnapGroup value="sliver" />
          <Toolbar.Root placement="block-start">
            <Toolbar.Leading>
              <HeaderButton
                i18nKey="details"
                icon={sfChevronForward}
                onClick={() => pushRoute(room ?? 'global')}
              />
            </Toolbar.Leading>
            <Toolbar.Title>
              <Readable>{getName(room ?? 'home')}</Readable>
            </Toolbar.Title>
            <Toolbar.Trailing>
              {room ? (
                <HeaderButton
                  i18nKey="close"
                  icon={sfXmark}
                  onClick={() => selectRoom()}
                />
              ) : null}
            </Toolbar.Trailing>
          </Toolbar.Root>
        </Island.Header>
        <Island.Content>
          <Viewport.Padding edge="block-start" />
          <Island.SnapGroup value="header" />
          <EditingContext.Provider value={notEditing}>
            <StopContext.Provider value={createIslandStop}>
              <Stop name="cards">
                <Cards>
                  <CardSection
                    key={room}
                    objects={getOverview(room)}
                  />
                </Cards>
              </Stop>
            </StopContext.Provider>
          </EditingContext.Provider>
        </Island.Content>
      </Island.Root>
      {/* in here, as an island keeps some room above it for touches */}
      {isTurned$.value ? (
        <Button.Root
          aria-label={t(($) => $.resetView)}
          className="map-reset"
          data-above={isBelow ? '' : undefined}
          shape="circle"
          variant="glass"
          onClick={() => setTurned(false)}
        >
          <Button.Icon>
            <Symbol icon={sfViewfinder} />
          </Button.Icon>
        </Button.Root>
      ) : null}
    </Viewport.BlockEnd>
  );
};
