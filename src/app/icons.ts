import { sfArchivebox } from '@bradleyhodges/sfsymbols/sfArchivebox';
import { sfBathtub } from '@bradleyhodges/sfsymbols/sfBathtub';
import { sfBedDouble } from '@bradleyhodges/sfsymbols/sfBedDouble';
import { sfBrain } from '@bradleyhodges/sfsymbols/sfBrain';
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
import { sfScroll } from '@bradleyhodges/sfsymbols/sfScroll';
import { sfShower } from '@bradleyhodges/sfsymbols/sfShower';
import { sfSofa } from '@bradleyhodges/sfsymbols/sfSofa';
import { sfSquare } from '@bradleyhodges/sfsymbols/sfSquare';
import { sfStethoscope } from '@bradleyhodges/sfsymbols/sfStethoscope';
import { sfWindowVerticalOpen } from '@bradleyhodges/sfsymbols/sfWindowVerticalOpen';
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

/** The icon of a sidebar page: a room or any other one. */
export const getPageIcon = (page: string): SymbolIcon =>
  ({ ...pageIcons, ...roomIcons })[page as RoomName | StaticPage] ?? sfSquare;
