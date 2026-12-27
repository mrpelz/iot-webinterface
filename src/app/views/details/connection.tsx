import { Level } from '@iot/iot-monolith/tree';
import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { Symbol } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { LevelObject, serialized } from '../../api.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import {
  connectionIcons,
  getWifiIcon,
  linkIcons,
  onlineIcons,
} from '../../icons.js';
import { getTranslationFallback } from '../../state/translation.js';

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
export type TDevice = LevelObject[Level.DEVICE];

// not in `TDevice` as long as no room has such a device
type TESPNowDevice = {
  espNow: { device: TDevice };
  wifi: { device: TDevice };
};

const isESPNowDevice = (object: object): object is TESPNowDevice =>
  'espNow' in object;

/**
 * The ways a device is connected, the usual one first. Devices with ESP-NOW
 * have a second one: they only use WiFi while they are being updated.
 */
export const getConnections = (device: TDevice): [TDevice, TDevice?] => {
  const object: object = device;

  return isESPNowDevice(object)
    ? [object.espNow.device, object.wifi.device]
    : [device];
};

export type TLink = keyof typeof linkIcons;

/**
 * What links a device to the network, once it has introduced itself: only
 * devices with Ethernet send the address of its port, others leave it empty.
 */
export const useLink = (connection: TDevice): TLink | undefined => {
  const { hello } = ensureKeys(connection, 'hello');
  const { value: ethMacAddress } = useTypedEmitter(
    serialized(hello?.fields.ethMacAddress),
  );

  if (typeof ethMacAddress !== 'string') return undefined;

  return ethMacAddress ? 'ethernet' : 'wifi';
};

/** The bars of a WiFi signal (dBm, the higher the better), 1 to 3. */
export const getSignalBars = (rssi: number): number => {
  if (rssi >= -67) return 3;
  if (rssi >= -75) return 2;
  return 1;
};

export const ConnectionSymbol: FunctionComponent<{ connection: TDevice }> = ({
  connection,
}) => (
  <Symbol
    aria-label={getTranslationFallback(connection.$).value}
    icon={connectionIcons[connection.$ as keyof typeof connectionIcons]}
  />
);

export const LinkSymbol: FunctionComponent<{
  connection: TDevice;
  link: TLink;
}> = ({ connection, link }) => {
  const { hello } = ensureKeys(connection, 'hello');
  const { value: rssi } = useTypedEmitter(serialized(hello?.fields.wifiRssi));

  return (
    <Symbol
      aria-label={getTranslationFallback(link).value}
      icon={
        link === 'wifi' && rssi
          ? getWifiIcon(getSignalBars(rssi))
          : linkIcons[link]
      }
    />
  );
};

export const OnlineSymbol: FunctionComponent<{ isOnline: boolean }> = ({
  isOnline,
}) => (
  <Symbol
    aria-label={getTranslationFallback(isOnline ? 'online' : 'offline').value}
    icon={isOnline ? onlineIcons.online : onlineIcons.offline}
    style={{
      color: `var(--color-ui-system-${isOnline ? 'green' : 'red'})`,
    }}
  />
);
