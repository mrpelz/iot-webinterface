import { sfAntennaRadiowavesLeftAndRight } from '@bradleyhodges/sfsymbols/sfAntennaRadiowavesLeftAndRight';
import { sfArchivebox } from '@bradleyhodges/sfsymbols/sfArchivebox';
import { sfBathtub } from '@bradleyhodges/sfsymbols/sfBathtub';
import { sfBedDouble } from '@bradleyhodges/sfsymbols/sfBedDouble';
import { sfBrain } from '@bradleyhodges/sfsymbols/sfBrain';
import { sfCableConnector } from '@bradleyhodges/sfsymbols/sfCableConnector';
import { sfCheckmarkCircleFill } from '@bradleyhodges/sfsymbols/sfCheckmarkCircleFill';
import { sfCooktop } from '@bradleyhodges/sfsymbols/sfCooktop';
import { sfCpu } from '@bradleyhodges/sfsymbols/sfCpu';
import { sfDesktopcomputer } from '@bradleyhodges/sfsymbols/sfDesktopcomputer';
import { sfDoorLeftHandClosed } from '@bradleyhodges/sfsymbols/sfDoorLeftHandClosed';
import { sfDoorLeftHandOpen } from '@bradleyhodges/sfsymbols/sfDoorLeftHandOpen';
import { sfFlask } from '@bradleyhodges/sfsymbols/sfFlask';
import { sfGearshape } from '@bradleyhodges/sfsymbols/sfGearshape';
import { sfHouse } from '@bradleyhodges/sfsymbols/sfHouse';
import { sfLightbulbFill } from '@bradleyhodges/sfsymbols/sfLightbulbFill';
import { sfMap } from '@bradleyhodges/sfsymbols/sfMap';
import { sfNetwork } from '@bradleyhodges/sfsymbols/sfNetwork';
import { sfPersonalhotspot } from '@bradleyhodges/sfsymbols/sfPersonalhotspot';
import { sfScroll } from '@bradleyhodges/sfsymbols/sfScroll';
import { sfShower } from '@bradleyhodges/sfsymbols/sfShower';
import { sfSofa } from '@bradleyhodges/sfsymbols/sfSofa';
import { sfSquare } from '@bradleyhodges/sfsymbols/sfSquare';
import { sfStethoscope } from '@bradleyhodges/sfsymbols/sfStethoscope';
import { sfWifi } from '@bradleyhodges/sfsymbols/sfWifi';
import { sfWindowVerticalOpen } from '@bradleyhodges/sfsymbols/sfWindowVerticalOpen';
import { sfXmarkCircleFill } from '@bradleyhodges/sfsymbols/sfXmarkCircleFill';
import { SymbolIcon } from '@mrpelz/uikit-ish';

import type { RoomName, StaticPage } from './state/navigation.js';

/**
 * The icons of everything the home consists of, by entity. (Icons which only
 * belong to a control, e.g. a chevron, are imported where they are used.)
 *
 * To change one:
 *
 * 1. Pick a symbol in Apple's “SF Symbols” app, e.g. `shower.handheld`.
 * 2. Import it: `sf`, then its name in camel case, here `sfShowerHandheld`.
 * 3. Assign it to the entity below. Nothing else needs to be changed.
 *
 * Each list is complete: an entity without an icon (e.g. a new room) is a
 * type error.
 */

/** Rooms, by their name in the hierarchy (`$`). */
export const roomIcons: Record<RoomName, SymbolIcon> = {
  hallway: sfDoorLeftHandClosed,
  kitchen: sfCooktop,
  livingRoom: sfSofa,
  mrpelzBathroom: sfShower,
  mrpelzBedroom: sfBedDouble,
  office: sfDesktopcomputer,
  storageRoom: sfArchivebox,
  testRoom: sfFlask,
  tsiaBathroom: sfBathtub,
  tsiaBedroom: sfBedDouble,
};

/** All other pages of the sidebar. */
export const pageIcons: Record<StaticPage, SymbolIcon> = {
  devices: sfCpu,
  diagnostics: sfStethoscope,
  global: sfHouse,
  log: sfScroll,
  logicReasoning: sfBrain,
  map: sfMap,
  settings: sfGearshape,
  test: sfFlask,
};

/** States of a room, shown next to its name. */
export const roomStateIcons = {
  doorOpen: sfDoorLeftHandOpen,
  lightOn: sfLightbulbFill,
  windowOpen: sfWindowVerticalOpen,
} satisfies Record<string, SymbolIcon>;

/** How a device is connected, by the name of its connection (`$`). */
export const connectionIcons = {
  /**
   * Two links: directly to another device, without a network. Also for devices
   * which use WiFi for updates in addition.
   */
  espNowDevice: sfPersonalhotspot,
  /** An antenna: plain 433 MHz radio, only ever sending. */
  ev1527Device: sfAntennaRadiowavesLeftAndRight,
  /** Any network: which one is told by its link, see below. */
  ipDevice: sfNetwork,
} satisfies Record<string, SymbolIcon>;

/** What links a device to the network. */
export const linkIcons = {
  ethernet: sfCableConnector,
  wifi: sfWifi,
} satisfies Record<string, SymbolIcon>;

/**
 * The WiFi icon with only some of its bars filled, 1 to 3. Its layers are the
 * bars, the outermost first.
 */
export const getWifiIcon = (bars: number): SymbolIcon => ({
  ...linkIcons.wifi,
  svgPathData: linkIcons.wifi.svgPathData.map((layer, index, { length }) =>
    index < length - bars ? { ...layer, fillOpacity: 0.25 } : layer,
  ),
});

/** Whether a connection is online. */
export const onlineIcons = {
  offline: sfXmarkCircleFill,
  online: sfCheckmarkCircleFill,
} satisfies Record<string, SymbolIcon>;

/** The icon of a sidebar page: a room or any other one. */
export const getPageIcon = (page: string): SymbolIcon =>
  ({ ...pageIcons, ...roomIcons })[page as RoomName | StaticPage] ?? sfSquare;
