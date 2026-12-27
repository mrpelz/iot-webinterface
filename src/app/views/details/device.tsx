import { excludePattern, Level } from '@iot/iot-monolith/tree';
import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { Alert, List } from '@mrpelz/uikit-ish';
import { ComponentProps, Fragment, FunctionComponent } from 'preact';
import { useMemo } from 'preact/hooks';

import { serialized } from '../../api.js';
import {
  useMatch,
  useTypedCollector,
  useTypedCollectorEmitter,
  useTypedEmitter,
} from '../../hooks/use-api.js';
import {
  useAbsoluteTimeLabel,
  useDateFromEpoch,
  useRelativeTimeLabel,
} from '../../hooks/use-time-label.js';
import { api } from '../../main.js';
import { getHierarchyRoute } from '../../state/navigation.js';
import { pushRoute } from '../../state/stacks.js';
import { getObjectName } from '../../state/title.js';
import { camelCaseToWords } from '../../util/string.js';
import { ButtonItem, DetailItem, FlipItem, TriggerItem } from '../items.js';
import { Translation } from '../translation.js';
import {
  ConnectionSymbol,
  getConnections,
  getSignalBars,
  LinkSymbol,
  OnlineSymbol,
  TDevice,
  useLink,
} from './connection.js';
import { hasDetails } from './has-details.js';

type Hello = Exclude<
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  Extract<TDevice, { $: 'ipDevice' }>['hello'],
  undefined
>['fields'];

// by the bars of the WiFi symbol
const SIGNAL_QUALITIES = [undefined, 'weak', 'fair', 'good'] as const;

const getMacAddress = (identifier: number[]) =>
  identifier
    .map((byte) => byte.toString(16).padStart(2, '0').toUpperCase())
    .join(':');

// 3 bytes, read as one big-endian number
const getEv1527Identifier = (identifier: number[]) =>
  identifier.reduce((result, byte) => result * 256 + byte, 0);

const ConnectionItems: FunctionComponent<{
  connection: TDevice;
  isForUpdates: boolean;
}> = ({ connection, isForUpdates }) => {
  const { lastSeen } = ensureKeys(connection, 'lastSeen');
  const { online } = ensureKeys(connection, 'online');

  const ownLink = useLink(connection);
  const link = isForUpdates ? 'wifi' : ownLink;

  const { value: isOnline = false } = useTypedEmitter(serialized(online?.main));
  const { value: isSetOnline } = useTypedCollectorEmitter(
    serialized(online?.main),
  );
  const onlineChange = useAbsoluteTimeLabel(
    useDateFromEpoch(
      useTypedEmitter(serialized(online?.lastChange.main)).value,
    ),
  );
  const seen = useRelativeTimeLabel(
    useDateFromEpoch(useTypedEmitter(serialized(lastSeen?.main)).value),
  );

  return (
    <>
      <List.Item>
        <List.Leading>
          <List.Image variant="symbol">
            <ConnectionSymbol connection={connection} />
          </List.Image>
        </List.Leading>
        <List.Content>
          <List.Title>
            <Translation
              capitalize
              i18nKey={link ?? connection.$}
            />
            {isForUpdates ? (
              <>
                {' '}
                (<Translation i18nKey="onlyForUpdates" />)
              </>
            ) : null}
          </List.Title>
          {online ? (
            <List.Subtitle>
              <Translation i18nKey={isOnline ? 'online' : 'offline'} />
              {onlineChange ? (
                <>
                  {' '}
                  <Translation i18nKey="since" /> {onlineChange}
                </>
              ) : null}
            </List.Subtitle>
          ) : (
            <List.Subtitle>
              <Translation i18nKey="lastSeen" />: {seen ?? '—'}
            </List.Subtitle>
          )}
        </List.Content>
        {online && (isOnline || !isForUpdates) ? (
          <List.Trailing>
            <OnlineSymbol isOnline={isOnline} />
          </List.Trailing>
        ) : null}
      </List.Item>
      {online ? (
        <FlipItem
          flip={serialized(online.flip)}
          i18nKey="connect"
          isOn={isSetOnline}
        />
      ) : null}
    </>
  );
};

// what the device can do: its relays, buttons, sensors …
const FunctionsSection: FunctionComponent<{ device: TDevice }> = ({
  device,
}) => {
  const functions = useMemo(() => {
    const parentPath = serialized(device).$path?.slice(0, -1) ?? [];
    const parent = api.getObject(parentPath);

    // the timer of an output is a function of its own
    return Object.entries(parent ?? {})
      .filter(([, object]) => object?.level === Level.PROPERTY)
      .flatMap(([key, object]) =>
        'offTimer' in object
          ? [
              [key, object] as const,
              [`${key}OffTimer`, object.offTimer] as const,
            ]
          : [[key, object] as const],
      );
  }, [device]);

  if (functions.length === 0) return null;

  return (
    <List.Section>
      <List.Header prominence="nested">
        <List.Title>
          <Translation
            capitalize
            i18nKey="functions"
          />
        </List.Title>
      </List.Header>
      <List.Group>
        {functions.map(([key, object]) => (
          <List.Item key={key}>
            <List.Content>
              <List.Title
                render={
                  hasDetails(object) ? (
                    <button
                      type="button"
                      onClick={() => pushRoute(object.$id)}
                    />
                  ) : undefined
                }
              >
                {object.$path
                  ? getObjectName(object)
                  : camelCaseToWords(key).join(' ')}
              </List.Title>
            </List.Content>
            <List.Trailing>
              <List.Detail>
                <Translation i18nKey={object.$ ?? key} />
              </List.Detail>
              {hasDetails(object) ? <List.DrillIn /> : null}
            </List.Trailing>
          </List.Item>
        ))}
      </List.Group>
    </List.Section>
  );
};

// a single value a device introduces itself with, if it does
const HelloItem: FunctionComponent<{ hello: Hello; name: keyof Hello }> = ({
  hello,
  name,
}) => {
  const field = serialized(hello[name]);
  const { value } = useTypedEmitter(field);

  if (value === undefined || value === null || value === '') return null;

  return (
    <DetailItem i18nKey={name}>
      {typeof value === 'number' ? Math.round(value) : value}
      {field.unit ? (
        <>
          {' '}
          <Translation i18nKey={field.unit} />
        </>
      ) : null}
    </DetailItem>
  );
};

const SignalItem: FunctionComponent<{ connection: TDevice }> = ({
  connection,
}) => {
  const { hello } = ensureKeys(connection, 'hello');
  const { value } = useTypedEmitter(serialized(hello?.fields.wifiRssi));

  if (!value) return null;

  return (
    <DetailItem i18nKey="wifiRssi">
      <Translation i18nKey={SIGNAL_QUALITIES[getSignalBars(value)]} /> ({value}{' '}
      dBm){' '}
      <LinkSymbol
        connection={connection}
        link="wifi"
      />
    </DetailItem>
  );
};

const HelloSection: FunctionComponent<{ i18nKey: string }> = ({
  children,
  i18nKey,
}) => (
  <List.Section>
    <List.Header prominence="nested">
      <List.Title>
        <Translation
          capitalize
          i18nKey={i18nKey}
        />
      </List.Title>
    </List.Header>
    <List.Group>{children}</List.Group>
  </List.Section>
);

// what a device tells about itself, once it has: then each section has values
const HelloSections: FunctionComponent<{ connection: TDevice }> = ({
  connection,
}) => {
  const { hello } = ensureKeys(connection, 'hello');
  const link = useLink(connection);

  if (!hello || !link) return null;

  const { fields } = hello;

  return (
    <>
      <HelloSection i18nKey="network">
        {link === 'wifi' ? (
          <>
            <HelloItem
              hello={fields}
              name="wifiSsid"
            />
            <SignalItem connection={connection} />
          </>
        ) : (
          <HelloItem
            hello={fields}
            name="ethMacAddress"
          />
        )}
      </HelloSection>
      <HelloSection i18nKey="hardware">
        <HelloItem
          hello={fields}
          name="boardName"
        />
        <HelloItem
          hello={fields}
          name="hardwareName"
        />
        <HelloItem
          hello={fields}
          name="chipId"
        />
        <HelloItem
          hello={fields}
          name="dieTemp"
        />
      </HelloSection>
      <HelloSection i18nKey="firmware">
        <HelloItem
          hello={fields}
          name="pioEnvironment"
        />
        <HelloItem
          hello={fields}
          name="gitRevision"
        />
      </HelloSection>
    </>
  );
};

const AddressItems: FunctionComponent<{ connection: TDevice }> = ({
  connection,
}) => {
  const { host, port } = ensureKeys(connection, 'host', 'port');
  const { identifier } = ensureKeys(connection, 'identifier');

  if (host && port) {
    return (
      <>
        <DetailItem i18nKey="host">{host}</DetailItem>
        <DetailItem i18nKey="port">
          {connection.type === 'TCPDevice' ? 'tcp' : 'udp'}/{port}
        </DetailItem>
      </>
    );
  }

  if (!identifier) return null;

  return connection.type === 'Ev1527Device' ? (
    <DetailItem i18nKey="identifier">
      {getEv1527Identifier(identifier)}
    </DetailItem>
  ) : (
    <DetailItem i18nKey="macAddress">{getMacAddress(identifier)}</DetailItem>
  );
};

// what the other sections don't show
const TechnicalHelloItems: FunctionComponent<{ connection: TDevice }> = ({
  connection,
}) => {
  const { hello } = ensureKeys(connection, 'hello');

  if (!hello) return null;

  return (
    [
      'nodeName',
      'pioPlatform',
      'pioFramework',
      'flashId',
      'wifiMacAddress',
      'wifiBssid',
      'wifiChannel',
      'wifiPhyMode',
    ] as const
  ).map((name) => (
    <HelloItem
      key={name}
      hello={hello.fields}
      name={name}
    />
  ));
};

// only needed to debug a device, so closed at first
const TechnicalSection: FunctionComponent<{
  connections: TDevice[];
  device: TDevice;
}> = ({ connections, device }) => (
  <List.Section>
    <List.Group>
      <List.CollapsibleRoot>
        <List.Item>
          <List.Content>
            <List.Title render={<List.CollapsibleTrigger />}>
              <Translation
                capitalize
                i18nKey="technicalDetails"
              />
            </List.Title>
          </List.Content>
          <List.Trailing>
            <List.Disclosure />
          </List.Trailing>
        </List.Item>
        <List.CollapsiblePanel>
          {connections.map((connection) => (
            <Fragment key={connection.$}>
              <DetailItem i18nKey="type">{connection.type}</DetailItem>
              <DetailItem i18nKey="transportType">
                {connection.transportType}
              </DetailItem>
              <AddressItems connection={connection} />
              <TechnicalHelloItems connection={connection} />
            </Fragment>
          ))}
          <ButtonItem
            onClick={() =>
              pushRoute(getHierarchyRoute(serialized(device).$path))
            }
          >
            <Translation
              capitalize
              i18nKey="showInHierarchy"
            />
          </ButtonItem>
        </List.CollapsiblePanel>
      </List.CollapsibleRoot>
    </List.Group>
  </List.Section>
);

const ResetItem: FunctionComponent<{
  name: string;
  trigger: ComponentProps<typeof TriggerItem>['trigger'];
}> = ({ name, trigger }) => {
  const reset = useTypedCollector(trigger);

  return (
    <List.Item>
      <List.Content>
        <Alert.Root>
          <Alert.Trigger render={<List.Button destructive />}>
            <Translation
              capitalize
              i18nKey="restartDevice"
            />
          </Alert.Trigger>
          <Alert.Popup>
            <Alert.Header>
              <Alert.Title>
                <Translation
                  capitalize
                  i18nKey="restartDevice"
                />
              </Alert.Title>
              <Alert.Description>
                <Translation i18nKey="restartDeviceDescription" /> ({name})
              </Alert.Description>
            </Alert.Header>
            <Alert.Actions>
              <Alert.Action>
                <Translation
                  capitalize
                  i18nKey="cancel"
                />
              </Alert.Action>
              <Alert.Action
                variant="destructive"
                onClick={() => reset(null)}
              >
                <Translation
                  capitalize
                  i18nKey="restart"
                />
              </Alert.Action>
            </Alert.Actions>
          </Alert.Popup>
        </Alert.Root>
      </List.Content>
    </List.Item>
  );
};

const ActionSection: FunctionComponent<{ device: TDevice }> = ({ device }) => {
  const [identifyDevice] = useMatch(
    { $: 'identifyDevice' as const },
    excludePattern,
    device,
  );

  const [resetDevice] = useMatch(
    { $: 'resetDevice' as const },
    excludePattern,
    device,
  );

  if (!identifyDevice && !resetDevice) return null;

  return (
    <List.Section>
      <List.Group>
        {identifyDevice ? (
          <TriggerItem trigger={serialized(identifyDevice.main)}>
            <Translation
              capitalize
              i18nKey="identifyDevice"
            />
          </TriggerItem>
        ) : null}
        {resetDevice ? (
          <ResetItem
            name={getObjectName(device)}
            trigger={serialized(resetDevice.main)}
          />
        ) : null}
      </List.Group>
    </List.Section>
  );
};

export const Device: FunctionComponent<{ device: TDevice }> = ({ device }) => {
  const connections = useMemo(() => {
    const [connection, updateConnection] = getConnections(device);

    return updateConnection ? [connection, updateConnection] : [connection];
  }, [device]);

  return (
    <List.Root>
      <List.Section>
        <List.Group>
          {connections.map((connection, index) => (
            <ConnectionItems
              key={connection.$}
              connection={connection}
              isForUpdates={index > 0}
            />
          ))}
        </List.Group>
      </List.Section>
      <FunctionsSection device={device} />
      {connections.map((connection) => (
        <HelloSections
          key={connection.$}
          connection={connection}
        />
      ))}
      <ActionSection device={device} />
      <TechnicalSection
        connections={connections}
        device={device}
      />
    </List.Root>
  );
};
