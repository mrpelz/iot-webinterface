import {
  excludePattern,
  Level,
  levelObjectMatch,
} from '@iot/iot-monolith/tree';
import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { List, Stack } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { LevelObject, serialized, sortBy } from '../../api.js';
import { useMatch, useTypedEmitter } from '../../hooks/use-api.js';
import { useDateFromEpoch, useTimeLabel } from '../../hooks/use-time-label.js';
import { roomSorting } from '../../i18n/mapping.js';
import { pushRoute } from '../../state/stacks.js';
import { getName } from '../../state/translation.js';
import {
  ConnectionSymbol,
  getConnections,
  LinkSymbol,
  OnlineSymbol,
  TDevice,
  useLink,
} from '../details/connection.js';
import { DeviceSwipeActions } from '../details/device-actions.js';
import { ObjectName } from '../key.js';
import { Readable } from '../readable.js';

const mainDeviceMatch = {
  ...levelObjectMatch[Level.DEVICE],
  isSubDevice: false as const,
};

// some connections are either online or not, others only tell when the device
// was seen
const DeviceState: FunctionComponent<{ device: TDevice }> = ({ device }) => {
  const [connection, updateConnection] = getConnections(device);

  const { lastSeen } = ensureKeys(connection, 'lastSeen');
  const { online } = ensureKeys(connection, 'online');
  const { online: update } = updateConnection
    ? ensureKeys(updateConnection, 'online')
    : {};

  const { value: isOnline = false } = useTypedEmitter(serialized(online?.main));
  const { value: isUpdating } = useTypedEmitter(serialized(update?.main));
  const link = useLink(connection);
  const { value: time } = useTypedEmitter(
    serialized((lastSeen ?? online?.lastChange)?.main),
  );
  const timeLabel = useTimeLabel(useDateFromEpoch(time));

  return (
    <Stack
      align="center"
      axis="horizontal"
      spacing="small"
    >
      <List.Detail>{timeLabel ?? '—'}</List.Detail>
      {online ? <OnlineSymbol isOnline={isOnline} /> : null}
      {link ? (
        <List.Detail>
          <LinkSymbol
            connection={connection}
            link={link}
          />
        </List.Detail>
      ) : null}
      {isUpdating && updateConnection ? (
        <List.Detail>
          <LinkSymbol
            connection={updateConnection}
            link="wifi"
          />
        </List.Detail>
      ) : null}
    </Stack>
  );
};

const DeviceItem: FunctionComponent<{ device: TDevice }> = ({ device }) => {
  const [connection] = getConnections(device);

  return (
    <List.Item>
      <List.Leading>
        <List.Image variant="symbol">
          <ConnectionSymbol connection={connection} />
        </List.Image>
      </List.Leading>
      <List.Content>
        <List.Title
          render={
            <button
              type="button"
              onClick={() => pushRoute(serialized(device).$id)}
            />
          }
        >
          <ObjectName object={device} />
        </List.Title>
      </List.Content>
      <List.Trailing>
        <DeviceState device={device} />
        <List.DrillIn />
      </List.Trailing>
      <DeviceSwipeActions device={device} />
    </List.Item>
  );
};

const RoomSection: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  room: LevelObject[Level.ROOM];
}> = ({ room }) => {
  // the test room's devices are excluded from the home, but are to be seen here
  const devices = useMatch(mainDeviceMatch, undefined, room);

  if (devices.length === 0) return null;

  return (
    <List.Section>
      <List.Header>
        <List.Title>
          <Readable>{getName(room.$)}</Readable>
        </List.Title>
      </List.Header>
      <List.Group>
        {devices.map((device) => (
          <DeviceItem
            key={serialized(device).$id}
            device={device}
          />
        ))}
      </List.Group>
    </List.Section>
  );
};

/** The devices of all rooms, or of one. */
export const Devices: FunctionComponent<{ room?: string }> = ({
  room: only,
}) => {
  const rooms = useMatch(levelObjectMatch[Level.ROOM], excludePattern).filter(
    ({ $ }) => !only || $ === only,
  );

  return (
    <List.Root>
      {sortBy(rooms, '$', roomSorting).all.map((room) => (
        <RoomSection
          key={serialized(room).$id}
          room={room}
        />
      ))}
    </List.Root>
  );
};
