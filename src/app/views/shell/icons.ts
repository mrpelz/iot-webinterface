import { sfArchivebox } from '@bradleyhodges/sfsymbols/sfArchivebox';
import { sfBathtub } from '@bradleyhodges/sfsymbols/sfBathtub';
import { sfBedDouble } from '@bradleyhodges/sfsymbols/sfBedDouble';
import { sfBrain } from '@bradleyhodges/sfsymbols/sfBrain';
import { sfCooktop } from '@bradleyhodges/sfsymbols/sfCooktop';
import { sfCpu } from '@bradleyhodges/sfsymbols/sfCpu';
import { sfDesktopcomputer } from '@bradleyhodges/sfsymbols/sfDesktopcomputer';
import { sfDoorLeftHandClosed } from '@bradleyhodges/sfsymbols/sfDoorLeftHandClosed';
import { sfFlask } from '@bradleyhodges/sfsymbols/sfFlask';
import { sfForkKnife } from '@bradleyhodges/sfsymbols/sfForkKnife';
import { sfHouse } from '@bradleyhodges/sfsymbols/sfHouse';
import { sfMap } from '@bradleyhodges/sfsymbols/sfMap';
import { sfScroll } from '@bradleyhodges/sfsymbols/sfScroll';
import { sfSofa } from '@bradleyhodges/sfsymbols/sfSofa';
import { sfSquare } from '@bradleyhodges/sfsymbols/sfSquare';
import { sfStethoscope } from '@bradleyhodges/sfsymbols/sfStethoscope';
import { SymbolIcon } from '@mrpelz/uikit-ish';

const pageIcons: Partial<Record<string, SymbolIcon>> = {
  devices: sfCpu,
  diagnostics: sfStethoscope,
  diningRoom: sfForkKnife,
  global: sfHouse,
  hallway: sfDoorLeftHandClosed,
  kitchen: sfCooktop,
  livingRoom: sfSofa,
  log: sfScroll,
  logicReasoning: sfBrain,
  map: sfMap,
  mrpelzBathroom: sfBathtub,
  mrpelzBedroom: sfBedDouble,
  office: sfDesktopcomputer,
  storageRoom: sfArchivebox,
  test: sfFlask,
  testRoom: sfFlask,
  tsiaBathroom: sfBathtub,
  tsiaBedroom: sfBedDouble,
};

export const getPageIcon = (page: string): SymbolIcon =>
  pageIcons[page] ?? sfSquare;
