import './screensaver-infos.css';

import { Symbol } from '@mrpelz/uikit-ish';
import { ComponentChildren, FunctionComponent } from 'preact';

import { serialized } from '../api.js';
import { useTypedEmitter, useTypedEmitters } from '../hooks/use-api.js';
import { useAppliance } from '../hooks/use-appliance.js';
import {
  getPersonName,
  getPlaceLabel,
  LocatedPerson,
  usePeople,
} from '../hooks/use-people.js';
import {
  nextMinuteIncrement,
  useTimeIncrement,
} from '../hooks/use-time-label.js';
import { useDishwasher } from '../hooks/use-tracked.js';
import { useTrackedPerson } from '../hooks/use-tracker.js';
import { TextKey } from '../i18n/main.js';
import { infoIcons } from '../icons.js';
import {
  TAppliance,
  TBinarySensor,
  TDishwasher,
  TOpenSensor,
  TTrackedPerson,
} from '../objects.js';
import { building$, rooms$ } from '../state/navigation.js';
import { getObjectName } from '../state/title.js';
import { getName, locale$, t } from '../state/translation.js';
import { InfoName } from '../tiles.js';

// more don't fit
const MAX_ROWS = 5;

const Info: FunctionComponent<{ info: InfoName }> = ({ children, info }) => (
  <div className="screensaver-info">
    <div className="screensaver-info-content">
      <div className="screensaver-info-title">
        <Symbol icon={infoIcons[info]} />
        {getName(info)}
      </div>
      {children}
    </div>
  </div>
);

const Row: FunctionComponent<{ name: string }> = ({ children, name }) => (
  <li className="screensaver-info-row">
    <span className="screensaver-info-name">{name}</span>
    <span className="screensaver-info-value">{children}</span>
  </li>
);

/** As many as fit, and how many others there are. */
const Rows: FunctionComponent<{ rows: ComponentChildren[] }> = ({ rows }) => {
  const shown = rows.length > MAX_ROWS ? MAX_ROWS - 1 : MAX_ROWS;
  const others = rows.length - shown;

  return (
    <ul className="screensaver-info-rows">
      {rows.slice(0, shown)}
      {others > 0 ? <Row name={`+${others}`} /> : null}
    </ul>
  );
};

const Text: FunctionComponent = ({ children }) => (
  <span className="screensaver-info-text">{children}</span>
);

const AwayRow: FunctionComponent<{ person: TTrackedPerson }> = ({ person }) => {
  const { states } = useTrackedPerson(person);

  return <Row name={getObjectName(person)}>{states[1]}</Row>;
};

const getPlace = ({ areas, room }: LocatedPerson) =>
  // it can't always be told in which room
  room ? getPlaceLabel({ areas, room }) : t(($) => $.atHome);

/** Who is at home and where, then the members of the household who aren't. */
const People: FunctionComponent = () => {
  const { home, people: members } = building$.value?.floorplanTracker ?? {};
  const all = members ? [members.mrpelz, members.tsia] : [];

  const atHome = usePeople();
  const { value: isKnown } = useTypedEmitter(serialized(home?.anyone));
  const areHome = useTypedEmitters(
    all.map((member) => serialized(member.home)),
  );

  if (typeof isKnown !== 'boolean') return <Text>—</Text>;

  return (
    <Rows
      rows={[
        ...atHome.map((person) => (
          <Row
            key={person.key}
            name={getPersonName(person)}
          >
            {getPlace(person)}
          </Row>
        )),
        ...all
          .filter((_, index) => areHome[index] === false)
          .map((member, index) => (
            <AwayRow
              key={index}
              person={member}
            />
          )),
      ]}
    />
  );
};

/** Names of what is on or open, or that nothing is as far as that's known. */
const ActiveNames: FunctionComponent<{
  names: string[];
  noneKey: TextKey;
  states: (boolean | null | undefined)[];
}> = ({ names, noneKey, states }) => {
  const active = names.filter((_, index) => states[index]);

  if (active.length > 0) {
    return (
      <Rows
        rows={active.map((name) => (
          <Row
            key={name}
            name={name}
          />
        ))}
      />
    );
  }

  return (
    <Text>
      {states.length > 0 && states.every((state) => state === false)
        ? t(($) => $[noneKey])
        : '—'}
    </Text>
  );
};

/** What one of the rooms has of some kind, if it has any. */
type RoomObjects = {
  $: string;
  allLights?: TBinarySensor;
  allWindows?: TBinarySensor;
  ceilingLight?: TBinarySensor;
  window?: TOpenSensor;
};

const getRooms = () => (rooms$.value ?? []) as unknown as RoomObjects[];

/** The rooms with an open window, and the entry door. Other doors may be open. */
const WindowsAndDoors: FunctionComponent = () => {
  const windows = getRooms().flatMap(({ $, allWindows, window }) => {
    const isOpen = allWindows?.main ?? window?.open.main;

    return isOpen ? { isOpen, name: getName($) } : [];
  });

  const areOpen = useTypedEmitters(
    windows.map(({ isOpen }) => serialized(isOpen)),
  );
  const { value: isDoorOpen } = useTypedEmitter(
    serialized(building$.value?.entryDoor.open.main),
  );

  return (
    <ActiveNames
      names={[getName('entryDoor'), ...windows.map(({ name }) => name)]}
      noneKey="allClosed"
      states={[isDoorOpen, ...areOpen]}
    />
  );
};

/** The rooms where some light is on. */
const Lights: FunctionComponent = () => {
  const lights = getRooms().flatMap(({ $, allLights, ceilingLight }) => {
    const isOn = allLights?.main ?? ceilingLight?.main;

    return isOn ? { isOn, name: getName($) } : [];
  });

  return (
    <ActiveNames
      names={lights.map(({ name }) => name)}
      noneKey="allLightsOff"
      states={useTypedEmitters(lights.map(({ isOn }) => serialized(isOn)))}
    />
  );
};

const ApplianceRow: FunctionComponent<{ appliance: TAppliance }> = ({
  appliance,
}) => {
  const { isRunning, remainingMinutes, stage, state } = useAppliance(appliance);

  return (
    <Row name={getObjectName(appliance)}>
      {[
        getName((isRunning && state !== 'paused' && stage) || state),
        isRunning && remainingMinutes ? `${remainingMinutes} min` : [],
      ]
        .flat()
        .join(' · ')}
    </Row>
  );
};

const DishwasherRow: FunctionComponent<{ dishwasher: TDishwasher }> = ({
  dishwasher,
}) => (
  <Row name={getObjectName(dishwasher)}>{useDishwasher(dishwasher).label}</Row>
);

/** What the appliances do, and for how long. */
const Appliances: FunctionComponent = () => {
  const { kitchen, storageRoom } = building$.value?.firstFloor ?? {};
  const { dishwasher } = kitchen ?? {};
  const { dryer, washer } = storageRoom ?? {};

  return (
    <Rows
      rows={[
        washer ? (
          <ApplianceRow
            key="washer"
            appliance={washer}
          />
        ) : (
          []
        ),
        dryer ? (
          <ApplianceRow
            key="dryer"
            appliance={dryer}
          />
        ) : (
          []
        ),
        dishwasher ? (
          <DishwasherRow
            key="dishwasher"
            dishwasher={dishwasher}
          />
        ) : (
          []
        ),
      ].flat()}
    />
  );
};

const contents = {
  appliances: Appliances,
  lights: Lights,
  people: People,
  windowsAndDoors: WindowsAndDoors,
} satisfies Record<InfoName, FunctionComponent>;

/** One of the things to tell about the home, large enough to be read from afar. */
export const InfoTile: FunctionComponent<{ info: InfoName }> = ({ info }) => {
  const Content = contents[info];

  return (
    <Info info={info}>
      <Content />
    </Info>
  );
};

/** The date and the time, renewed with every minute. */
export const useClock = (): { date?: string; time?: string } => {
  const locale = locale$.value;
  const now = useTimeIncrement(nextMinuteIncrement);

  return {
    date: now?.toLocaleDateString(locale, {
      day: 'numeric',
      month: 'long',
      weekday: 'long',
    }),
    time: now?.toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
};

export const ClockTile: FunctionComponent = () => {
  const { date, time } = useClock();

  return (
    <div className="screensaver-info">
      <div className="screensaver-clock">
        <span className="screensaver-clock-time">{time}</span>
        <span className="screensaver-clock-date">{date}</span>
      </div>
    </div>
  );
};
