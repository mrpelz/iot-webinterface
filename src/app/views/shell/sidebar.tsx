import './sidebar.css';

import { sfInsetFilledLeadinghalfArrowLeadingRectangle } from '@bradleyhodges/sfsymbols/sfInsetFilledLeadinghalfArrowLeadingRectangle';
import { sfSparklesTv } from '@bradleyhodges/sfsymbols/sfSparklesTv';
import {
  excludePattern,
  Level,
  levelObjectMatch,
} from '@iot/iot-monolith/tree';
import { ensureKeys } from '@mrpelz/misc-utils/oop';
import {
  Badge,
  Button,
  Header,
  List,
  Page,
  Sidebar as SidebarComponent,
  Stack,
  Symbol,
  useSizeClass,
  Viewport,
} from '@mrpelz/uikit-ish';
import { ComponentChildren, FunctionComponent } from 'preact';
import { useMemo } from 'preact/hooks';

import { LevelObject, serialized, sortBy } from '../../api.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import { useAppliance } from '../../hooks/use-appliance.js';
import { useOccupancy } from '../../hooks/use-occupancy.js';
import { useDishwasher } from '../../hooks/use-tracked.js';
import { roomSorting } from '../../i18n/mapping.js';
import {
  getCardIcon,
  getPageIcon,
  pageIcons,
  roomStateIcons,
} from '../../icons.js';
import { api } from '../../main.js';
import { TAppliance, TDishwasher, TRoomTracking } from '../../objects.js';
import { setMenuVisible, setSidebarOpen } from '../../state/menu.js';
import {
  floors$,
  staticPagesBottom,
  staticPagesTop,
} from '../../state/navigation.js';
import { setScreensaverActive } from '../../state/screensaver.js';
import { activeRoot$, openStack, resetStack } from '../../state/stacks.js';
import { getObjectName } from '../../state/title.js';
import { getName, t } from '../../state/translation.js';
import { flags$ } from '../../util/flags.js';

const SETTINGS_PAGE = 'settings';

const openPage = (page: string) => {
  if (activeRoot$.value === page) {
    resetStack();
  } else {
    openStack(page);
  }

  setMenuVisible(false);
};

const AllLightState: FunctionComponent<{ room: LevelObject[Level.ROOM] }> = ({
  room,
}) => {
  const { main: allLights } = 'allLights' in room ? room.allLights : {};
  const { value: isOn } = useTypedEmitter(serialized(allLights));

  return isOn ? (
    <Symbol
      icon={roomStateIcons.lightOn}
      style={{ color: 'var(--color-ui-system-yellow)' }}
    />
  ) : null;
};

const AllWindowsState: FunctionComponent<{ room: LevelObject[Level.ROOM] }> = ({
  room,
}) => {
  const allWindows = 'allWindows' in room ? room.allWindows.main : undefined;
  const { value: isOpen } = useTypedEmitter(serialized(allWindows));

  return isOpen ? (
    <Symbol
      icon={roomStateIcons.windowOpen}
      style={{ color: 'var(--color-ui-system-red)' }}
    />
  ) : null;
};

const DoorState: FunctionComponent<{ room: LevelObject[Level.ROOM] }> = ({
  room,
}) => {
  const door = 'door' in room ? room.door.open.main : undefined;
  const { value: isOpen } = useTypedEmitter(serialized(door));

  return isOpen ? <Symbol icon={roomStateIcons.doorOpen} /> : null;
};

/** While something runs, and once it wants to be emptied. */
const RunningSymbol: FunctionComponent<{
  isFinished: boolean;
  isRunning: boolean;
  object: object;
}> = ({ isFinished, isRunning, object }) =>
  isRunning || isFinished ? (
    <Symbol
      icon={getCardIcon(object).icon}
      aria-label={[
        getObjectName(object),
        t(($) => $[isRunning ? 'running' : 'finished']),
      ].join(', ')}
      style={{
        color: `var(--color-ui-system-${isRunning ? 'blue' : 'green'})`,
      }}
    />
  ) : null;

const ApplianceState: FunctionComponent<{ appliance: TAppliance }> = ({
  appliance,
}) => {
  const { isRunning, state } = useAppliance(appliance);

  return (
    <RunningSymbol
      isFinished={state === 'finished'}
      isRunning={isRunning}
      object={appliance}
    />
  );
};

const DishwasherState: FunctionComponent<{ dishwasher: TDishwasher }> = ({
  dishwasher,
}) => (
  <RunningSymbol
    {...useDishwasher(dishwasher)}
    object={dishwasher}
  />
);

const AppliancesState: FunctionComponent<{
  room: LevelObject[Level.ROOM];
}> = ({ room }) => {
  const { dishwasher, dryer, washer } = ensureKeys(
    room,
    'dishwasher',
    'dryer',
    'washer',
  );

  return (
    <>
      {washer ? <ApplianceState appliance={washer} /> : null}
      {dryer ? <ApplianceState appliance={dryer} /> : null}
      {dishwasher ? <DishwasherState dishwasher={dishwasher} /> : null}
    </>
  );
};

/** How many people are in a room, or a dot if it can't be told. */
const OccupancyBadge: FunctionComponent<{ room: LevelObject[Level.ROOM] }> = ({
  room,
}) => {
  const { tracking } = ensureKeys(
    room as { tracking?: TRoomTracking },
    'tracking',
  );
  const { isOccupied, people, states } = useOccupancy(tracking);

  return isOccupied ? (
    <Badge
      aria-label={states[0]}
      className="sidebar-badge"
      placement="symbol"
      role="img"
      tint="var(--color-ui-system-green)"
    >
      {people.length || null}
    </Badge>
  ) : null;
};

const PageItem: FunctionComponent<{
  badge?: ComponentChildren;
  page: string;
  state?: ComponentChildren;
}> = ({ badge, page, state }) => {
  const isActive = activeRoot$.value === page;

  return (
    <List.Item selected={isActive}>
      <List.Leading>
        <List.Image
          className="sidebar-icon"
          variant="symbol"
        >
          <Symbol icon={getPageIcon(page)}>{badge}</Symbol>
        </List.Image>
      </List.Leading>
      <List.Content>
        <List.Title
          render={
            <button
              aria-current={isActive ? 'page' : undefined}
              type="button"
              onClick={() => openPage(page)}
            />
          }
        >
          {getName(page)}
        </List.Title>
      </List.Content>
      {state ? <List.Trailing>{state}</List.Trailing> : null}
    </List.Item>
  );
};

const Floor: FunctionComponent<{
  floor: LevelObject[Level.FLOOR];
}> = ({ floor }) => {
  const rooms = useMemo(
    () =>
      sortBy(
        api.match(levelObjectMatch[Level.ROOM], excludePattern, floor),
        '$',
        roomSorting,
      ).all,
    [floor],
  );

  return (
    <List.Section>
      <List.Header prominence="nested">
        <List.Title>{getName(floor.$)}</List.Title>
      </List.Header>
      <List.Group>
        {rooms.map((room) => (
          <PageItem
            key={room.$}
            badge={<OccupancyBadge room={room} />}
            page={room.$}
            state={
              <Stack
                axis="horizontal"
                spacing="small"
              >
                <AppliancesState room={room} />
                <AllWindowsState room={room} />
                <DoorState room={room} />
                <AllLightState room={room} />
              </Stack>
            }
          />
        ))}
      </List.Group>
    </List.Section>
  );
};

export const Sidebar: FunctionComponent = () => {
  const isCompact = useSizeClass() === 'compact';

  return (
    <SidebarComponent.Root aria-label={t(($) => $.menu)}>
      <Header.Root>
        {isCompact ? null : (
          <Viewport.BlockStart>
            <SidebarComponent.Toolbar>
              <Button.Root
                aria-label={t(($) => $.menu)}
                tint="var(--uikit-glass-content)"
                onClick={() => setSidebarOpen(false)}
              >
                <Button.Icon>
                  <Symbol
                    icon={sfInsetFilledLeadinghalfArrowLeadingRectangle}
                  />
                </Button.Icon>
              </Button.Root>
            </SidebarComponent.Toolbar>
          </Viewport.BlockStart>
        )}
        <Page.Root>
          <Viewport.Padding edge="block-start" />
          <List.Root listStyle="sidebar">
            <List.Section>
              <List.Group>
                {staticPagesTop.map((page) => (
                  <PageItem
                    key={page}
                    page={page}
                  />
                ))}
              </List.Group>
            </List.Section>
            {floors$.value?.map((floor) => (
              <Floor
                key={floor.$}
                floor={floor}
              />
            ))}
            <List.Section>
              <List.Group>
                {staticPagesBottom
                  .filter((page) => page !== SETTINGS_PAGE)
                  .map((page) => (
                    <PageItem
                      key={page}
                      page={page}
                    />
                  ))}
              </List.Group>
            </List.Section>
          </List.Root>
          <Viewport.Padding edge="block-end" />
        </Page.Root>
      </Header.Root>
      <Viewport.BlockEnd>
        <SidebarComponent.Toolbar>
          <Button.Root
            aria-label={t(($) => $[SETTINGS_PAGE])}
            shape="circle"
            tint={
              activeRoot$.value === SETTINGS_PAGE
                ? undefined
                : 'var(--uikit-glass-content)'
            }
            onClick={() => openPage(SETTINGS_PAGE)}
          >
            <Button.Icon>
              <Symbol icon={pageIcons.settings} />
            </Button.Icon>
          </Button.Root>
          {flags$.screensaverEnable.value ? (
            <Button.Root
              aria-label={t(($) => $.startScreensaver)}
              shape="circle"
              tint="var(--uikit-glass-content)"
              onClick={() => setScreensaverActive(true)}
            >
              <Button.Icon>
                <Symbol icon={sfSparklesTv} />
              </Button.Icon>
            </Button.Root>
          ) : null}
        </SidebarComponent.Toolbar>
      </Viewport.BlockEnd>
    </SidebarComponent.Root>
  );
};
