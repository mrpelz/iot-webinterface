import { sfChevronForward } from '@bradleyhodges/sfsymbols/sfChevronForward';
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

import { AnyObject, getId } from '../../api.js';
import { EditingContext, notEditing } from '../../hooks/use-card-layout.js';
import { useWidth } from '../../hooks/use-width.js';
import { TextKey } from '../../i18n/main.js';
import { selection$, selectLess } from '../../state/map.js';
import { building$, RoomName, rooms$, root$ } from '../../state/navigation.js';
import { pushRoute } from '../../state/stacks.js';
import { getName, t } from '../../state/translation.js';
import { Cards, CardSection, ShownCardsContext } from '../cards/main.js';
import { getDetailsKind } from '../details/kind.js';
import { Details } from '../details/main.js';
import { ObjectName } from '../key.js';
import { Readable } from '../readable.js';
import { Stop, StopContext } from '../stop.js';
import { findElement, MapElement } from './map-elements.js';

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

/** What it's called, and how many others are at the same place. */
const ElementName: FunctionComponent<{ element: MapElement }> = ({
  element: { things },
}) => (
  <>
    {things[0] ? <ObjectName object={things[0]} /> : null}
    {things.length > 1 ? ` +${things.length - 1}` : null}
  </>
);

/**
 * Tells about what is selected on the map, or about all of it: at the bottom, or
 * at the side where there is enough room.
 */
export const MapIsland: FunctionComponent = () => {
  const { key, room } = selection$.value;
  const element = key ? findElement(key) : undefined;
  const cards = element?.cards ?? getOverview(room);

  // several have details of their own, behind their cards
  const [thing] = element?.things.length === 1 ? element.things : [];
  // where to read on, if there is such a page
  const page = thing && getDetailsKind(thing) === 'page' && getId(thing);
  const route = element ? page : (room ?? 'global');

  const ref = useRef<HTMLDivElement>(null);

  // something else is to be seen at once
  const firstStop = cards.length > 0 ? 'cards' : 'all';
  const [stop, setStop] = useState(firstStop);
  useEffect(() => setStop(firstStop), [firstStop, key, room]);

  return (
    <Viewport.BlockEnd
      ref={ref}
      edgeEffect="none"
    >
      <Island.Root
        compact={isTooNarrow(useWidth(ref))}
        snapPoint={stop}
        onSnapPointChange={setStop}
      >
        <Island.Header>
          <Island.Grabber />
          <Toolbar.Root placement="block-start">
            <Toolbar.Leading>
              {route ? (
                <HeaderButton
                  i18nKey="details"
                  icon={sfChevronForward}
                  onClick={() => pushRoute(route)}
                />
              ) : null}
            </Toolbar.Leading>
            <Toolbar.Title>
              {element ? (
                <ElementName element={element} />
              ) : (
                <Readable>{getName(room ?? 'home')}</Readable>
              )}
            </Toolbar.Title>
            <Toolbar.Trailing>
              {key || room ? (
                <HeaderButton
                  i18nKey="close"
                  icon={sfXmark}
                  onClick={selectLess}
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
              {cards.length > 0 ? (
                <Stop name="cards">
                  <Cards>
                    <CardSection
                      key={key ?? room}
                      objects={cards}
                    />
                  </Cards>
                </Stop>
              ) : null}
              {thing ? (
                <>
                  <ShownCardsContext.Provider value={cards}>
                    <Details
                      key={key}
                      object={thing as AnyObject}
                    />
                  </ShownCardsContext.Provider>
                  <Stop name="all">
                    <Viewport.Padding edge="block-end" />
                  </Stop>
                </>
              ) : null}
            </StopContext.Provider>
          </EditingContext.Provider>
        </Island.Content>
      </Island.Root>
    </Viewport.BlockEnd>
  );
};
