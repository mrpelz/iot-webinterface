import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useState } from 'preact/hooks';

import { serialized } from '../../api.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import { getPersonName, Person } from '../../hooks/use-occupancy.js';
import {
  useAbsoluteTimeLabel,
  useDateFromEpoch,
} from '../../hooks/use-time-label.js';
import { useHome, useTrackedPerson } from '../../hooks/use-tracker.js';
import {
  TTrackedCameras,
  TTrackedHome,
  TTrackedPerson,
} from '../../objects.js';
import { building$ } from '../../state/navigation.js';
import { getName, t } from '../../state/translation.js';
import { getPercentage } from '../../util/string.js';
import { DetailItem, TimeItem } from '../items.js';
import { Key } from '../key.js';
import { getHeightLabel, usePersonStream } from '../person-streams.js';
import { Stream, Streams } from '../stream.js';
import { PassingItem } from './occupancy.js';

/** Who is at home, where they are seen, and who came and left last. */
export const TrackedHome: FunctionComponent<{ home: TTrackedHome }> = ({
  home,
}) => {
  const { people } = useHome(home);

  const { value: lastArrival } = useTypedEmitter(serialized(home.lastArrival));
  const { value: lastDeparture } = useTypedEmitter(
    serialized(home.lastDeparture),
  );

  // only those a camera sees right now
  const { value: seen } = useTypedEmitter(
    serialized(building$.value?.floorplanTracker.people.main),
  );
  const rooms = new Map(
    ((seen ?? []) as { name: string | null; room: string | null }[]).map(
      ({ name, room }) => [name, room],
    ),
  );

  return (
    <List.Root>
      <List.Section>
        <List.Group>
          {people.length > 0 ? (
            people.map((person, index) => {
              const room = person.name && rooms.get(person.name);

              return (
                <List.Item key={person.key ?? index}>
                  <List.Content>
                    <List.Title>{getPersonName(person)}</List.Title>
                    {person.name ? (
                      <List.Subtitle>{t(($) => $[person.kind])}</List.Subtitle>
                    ) : null}
                  </List.Content>
                  <List.Trailing>
                    {room ? <List.Detail>{getName(room)}</List.Detail> : null}
                  </List.Trailing>
                </List.Item>
              );
            })
          ) : (
            <List.Item>
              <List.Content>
                <List.Title>{t(($) => $.nobodyHome)}</List.Title>
              </List.Content>
            </List.Item>
          )}
        </List.Group>
      </List.Section>
      <List.Section>
        <List.Group>
          <PassingItem
            i18nKey="lastArrival"
            who={(lastArrival ?? undefined) as Person | undefined}
          />
          <PassingItem
            i18nKey="lastDeparture"
            who={(lastDeparture ?? undefined) as Person | undefined}
          />
        </List.Group>
      </List.Section>
    </List.Root>
  );
};

/** Where someone is, how sure that is, and where else they may be. */
export const TrackedPerson: FunctionComponent<{ person: TTrackedPerson }> = ({
  person,
}) => {
  const { isHome } = useTrackedPerson(person);
  const stream = usePersonStream(person);

  const { value: activity } = useTypedEmitter(serialized(person.activity));
  const { value: confidence } = useTypedEmitter(serialized(person.confidence));
  const { value: cameras } = useTypedEmitter(serialized(person.cameras));
  const { value: heightM } = useTypedEmitter(serialized(person.heightM));
  const { value: headingRoom } = useTypedEmitter(
    serialized(person.headingRoom),
  );
  const { value: others } = useTypedEmitter(serialized(person.others));
  const { value: room } = useTypedEmitter(serialized(person.room));

  const seenBy = (cameras ?? []) as string[];
  const otherRooms = (others ?? []) as { confidence: number; room: string }[];

  // from then on, not to have everything below it jump back up
  const { value: isSeen } = useTypedEmitter(serialized(person.seen));
  const [wasSeen, setWasSeen] = useState(false);
  if (isSeen && !wasSeen) setWasSeen(true);

  return (
    <>
      {wasSeen ? (
        <Streams>
          {/* on iOS, whatever is above a running video in a sheet flickers, so
              there is nothing: all that is known is in the list */}
          <Stream
            isPortrait
            src={stream}
            title={stream ? undefined : t(($) => $.outOfSight)}
          />
        </Streams>
      ) : null}
      <List.Root>
        <List.Section>
          <List.Group>
            <DetailItem i18nKey="state">
              {isHome === undefined
                ? undefined
                : t(($) => $[isHome ? 'atHome' : 'away'])}
            </DetailItem>
            {isHome ? (
              <DetailItem i18nKey="room">
                {room ? getName(room) : t(($) => $.unknown)}
              </DetailItem>
            ) : null}
            <TimeItem
              i18nKey="since"
              time={serialized(
                isHome === false ? person.awaySince : person.since,
              )}
            />
            {typeof confidence === 'number' ? (
              <DetailItem i18nKey="confidence">
                {getPercentage(confidence)}
              </DetailItem>
            ) : null}
          </List.Group>
        </List.Section>
        {isHome ? (
          <List.Section>
            <List.Group>
              {activity ? (
                <DetailItem i18nKey="activity">
                  {getName(
                    activity === 'out of sight' ? 'outOfSight' : activity,
                  )}
                </DetailItem>
              ) : null}
              {headingRoom ? (
                <DetailItem i18nKey="headingTo">
                  {getName(headingRoom)}
                </DetailItem>
              ) : null}
              {typeof heightM === 'number' ? (
                <DetailItem i18nKey="height">
                  {getHeightLabel(heightM)}
                </DetailItem>
              ) : null}
              <DetailItem i18nKey="cameras">
                {seenBy.length > 0 ? <Key>{seenBy.join(', ')}</Key> : null}
              </DetailItem>
              <TimeItem
                i18nKey="lastSeen"
                time={serialized(person.lastSeen)}
              />
            </List.Group>
          </List.Section>
        ) : null}
        {otherRooms.length > 0 ? (
          <List.Section>
            <List.Header prominence="nested">
              <List.Title>{t(($) => $.otherwise)}</List.Title>
            </List.Header>
            <List.Group>
              {otherRooms.map((other) => (
                <List.Item key={other.room}>
                  <List.Content>
                    <List.Title>{getName(other.room)}</List.Title>
                  </List.Content>
                  <List.Trailing>
                    <List.Detail>{getPercentage(other.confidence)}</List.Detail>
                  </List.Trailing>
                </List.Item>
              ))}
            </List.Group>
          </List.Section>
        ) : null}
      </List.Root>
    </>
  );
};

const cameraNames = ['hallway', 'camera2', 'camera3', 'camera4'] as const;

const CameraItem: FunctionComponent<{
  camera: TTrackedCameras['hallway'];
  name: string;
}> = ({ camera, name }) => {
  const { value: isConnected } = useTypedEmitter(serialized(camera.connected));
  const { value: fps } = useTypedEmitter(serialized(camera.fps));
  const { value: lag } = useTypedEmitter(serialized(camera.lagS));
  const { value: drift } = useTypedEmitter(serialized(camera.drift));
  const { value: isPrivate } = useTypedEmitter(serialized(camera.privacy));
  const { value: privateUntil } = useTypedEmitter(
    serialized(camera.privacyUntil),
  );
  const until = useAbsoluteTimeLabel(useDateFromEpoch(privateUntil));

  const states = (() => {
    if (!isConnected) return [t(($) => $.offline)];
    if (isPrivate) {
      return [
        t(($) => $.notWatching),
        until ? t(($) => $.untilTime, { time: until }) : undefined,
      ];
    }

    return [
      typeof fps === 'number' ? `${Math.round(fps)} fps` : undefined,
      typeof lag === 'number' ? `${lag.toFixed(1)} s` : undefined,
      drift ?? undefined,
    ];
  })();

  return (
    <DetailItem technicalKey={name}>
      {states.filter(Boolean).join(' · ')}
    </DetailItem>
  );
};

/** The cameras of the tracker, and whether they are watching. */
export const TrackedCameras: FunctionComponent<{
  cameras: TTrackedCameras;
}> = ({ cameras }) => (
  <List.Root>
    <List.Section>
      <List.Group>
        {cameraNames.map((name) => (
          <CameraItem
            key={name}
            camera={cameras[name]}
            name={name}
          />
        ))}
      </List.Group>
    </List.Section>
  </List.Root>
);
