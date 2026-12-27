import { sfCheckmarkCircleFill } from '@bradleyhodges/sfsymbols/sfCheckmarkCircleFill';
import { sfXmarkCircleFill } from '@bradleyhodges/sfsymbols/sfXmarkCircleFill';
import { excludePattern, Level } from '@iot/iot-monolith/tree';
import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { List, Symbol } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { LevelObject, serialized } from '../../api.js';
import {
  useMatch,
  useTypedCollectorEmitter,
  useTypedEmitter,
} from '../../hooks/use-api.js';
import { getTranslationFallback } from '../../state/translation.js';
import { DetailItem, FlipItem, TimeItem, TriggerItem } from './items.js';

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
export type TDevice = LevelObject[Level.DEVICE];

// the comma-separated values a device introduces itself with, in their order
const HELLO_KEYS = [
  undefined,
  'nodeName',
  'boardName',
  'hardwareName',
  'gitRevision',
  'pioEnvironment',
  'pioPlatform',
  'pioFramework',
  'chipId',
  'flashId',
  'ethernetMacAddress',
  'wifiMacAddress',
  'wifiBssid',
  'wifiChannel',
  'wifiRssi',
  'wifiPhyMode',
  'wifiSsid',
  'dieTemperature',
] as const;

const NO_TEMPERATURE = 'BYE';

const getMacAddress = (identifier: number[]) =>
  identifier
    .map((byte) => byte.toString(16).padStart(2, '0').toUpperCase())
    .join(':');

// 3 bytes, read as one big-endian number
const getEv1527Identifier = (identifier: number[]) =>
  identifier.reduce((result, byte) => result * 256 + byte, 0);

export const OnlineSymbol: FunctionComponent<{ isOnline: boolean }> = ({
  isOnline,
}) => (
  <Symbol
    aria-label={getTranslationFallback(isOnline ? 'online' : 'offline').value}
    icon={isOnline ? sfCheckmarkCircleFill : sfXmarkCircleFill}
    style={{
      color: `var(--color-ui-system-${isOnline ? 'green' : 'red'})`,
    }}
  />
);

const AddressItems: FunctionComponent<{ device: TDevice }> = ({ device }) => {
  const { type } = device;
  const { host, port } = ensureKeys(device, 'host', 'port');
  const { identifier } = ensureKeys(device, 'identifier');

  switch (type) {
    case 'ESPNowDevice': {
      return identifier ? (
        <DetailItem i18nKey="wifiMacAddress">
          {getMacAddress(identifier)}
        </DetailItem>
      ) : null;
    }
    case 'Ev1527Device': {
      return identifier ? (
        <DetailItem i18nKey="identifier">
          {getEv1527Identifier(identifier)}
        </DetailItem>
      ) : null;
    }
    case 'TCPDevice':
    case 'UDPDevice': {
      return host && port ? (
        <>
          <DetailItem i18nKey="host">{host}</DetailItem>
          <DetailItem i18nKey="port">
            {type === 'TCPDevice' ? 'tcp' : 'udp'}/{port}
          </DetailItem>
        </>
      ) : null;
    }
    default: {
      return null;
    }
  }
};

const OnlineItems: FunctionComponent<{ device: TDevice }> = ({ device }) => {
  const { lastSeen } = ensureKeys(device, 'lastSeen');
  const { online } = ensureKeys(device, 'online');

  const { value: isOnline } = useTypedEmitter(serialized(online?.main));
  const { value: isSetOnline } = useTypedCollectorEmitter(
    serialized(online?.main),
  );

  return (
    <>
      {online ? (
        <>
          <FlipItem
            flip={serialized(online.flip)}
            i18nKey="setOnline"
            isOn={isSetOnline}
          />
          <DetailItem i18nKey="online">
            {isOnline === undefined ? null : (
              <OnlineSymbol isOnline={isOnline} />
            )}
          </DetailItem>
          <TimeItem
            i18nKey="lastChange"
            time={serialized(online.lastChange.main)}
          />
        </>
      ) : null}
      {lastSeen ? (
        <TimeItem
          i18nKey="lastSeen"
          time={serialized(lastSeen.main)}
        />
      ) : null}
    </>
  );
};

const HelloSection: FunctionComponent<{ device: TDevice }> = ({ device }) => {
  const { hello } = ensureKeys(device, 'hello');
  const { value: helloValue } = useTypedEmitter(serialized(hello?.main));

  if (!helloValue) return null;

  const values = helloValue.split(',');

  return (
    <List.Section>
      <List.Group>
        {HELLO_KEYS.map((key, index) => {
          const value = values[index];
          if (!key || !value || value === NO_TEMPERATURE) return null;

          return (
            <DetailItem
              key={key}
              i18nKey={key}
            >
              {key === 'wifiRssi' ? `${value} dBm` : value}
            </DetailItem>
          );
        })}
      </List.Group>
    </List.Section>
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
            identify device
          </TriggerItem>
        ) : null}
        {resetDevice ? (
          <TriggerItem trigger={serialized(resetDevice.main)}>
            reset device
          </TriggerItem>
        ) : null}
      </List.Group>
    </List.Section>
  );
};

export const Device: FunctionComponent<{ device: TDevice }> = ({ device }) => (
  <List.Root>
    <List.Section>
      <List.Group>
        <DetailItem i18nKey="type">{device.type}</DetailItem>
        <DetailItem i18nKey="transportType">{device.transportType}</DetailItem>
        <AddressItems device={device} />
      </List.Group>
    </List.Section>
    <List.Section>
      <List.Group>
        <OnlineItems device={device} />
      </List.Group>
    </List.Section>
    <HelloSection device={device} />
    <ActionSection device={device} />
  </List.Root>
);
