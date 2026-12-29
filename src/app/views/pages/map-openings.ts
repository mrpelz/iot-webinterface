import type { RoomName } from '../../state/navigation.js';
import type { Point } from './map-rooms.js';

/**
 * A door or window in the model, all in m. It turns around its hinge, `angle`
 * is how far when it's open: in degrees, counterclockwise as seen from above.
 */
export type Opening = {
  angle: number;
  bottom: number;
  /** How thick the wall is. */
  depth: number;
  /** The side opposite to the hinge, where it is when it's closed. */
  end: Point;
  hinge: Point;
  kind: 'door' | 'window';
  /** What tells whether it's open: a room and the name in there, if any. */
  sensor?: readonly [room: RoomName, name: string];
  top: number;
};

const DOOR = { bottom: 0, depth: 0.11, kind: 'door', top: 2.165 } as const;
const WINDOW = {
  angle: 40,
  bottom: 0.68,
  depth: 0.31,
  kind: 'window',
  top: 2.45,
} as const;

/** From the floor plan (the PDF), which also shows how they turn. */
export const openings: readonly Opening[] = [
  // doors
  {
    ...DOOR,
    angle: 80,
    depth: 0.235,
    end: [4.71, 0.19],
    hinge: [3.72, 0.19],
    sensor: ['hallway', 'door'],
  },
  {
    ...DOOR,
    angle: 80,
    end: [4.82, 8.57],
    hinge: [4.82, 7.69],
    sensor: ['storageRoom', 'door'],
  },
  {
    ...DOOR,
    angle: 80,
    end: [4.82, 5.58],
    hinge: [4.82, 6.32],
    sensor: ['mrpelzBathroom', 'door'],
  },
  {
    ...DOOR,
    angle: -80,
    end: [4.82, 3.68],
    hinge: [4.82, 2.94],
    sensor: ['tsiaBathroom', 'door'],
  },
  {
    ...DOOR,
    angle: 80,
    end: [3.5, 6.42],
    hinge: [3.5, 5.56],
    sensor: ['mrpelzBedroom', 'door'],
  },
  {
    ...DOOR,
    angle: -80,
    end: [3.5, 3.57],
    hinge: [3.5, 4.44],
    sensor: ['tsiaBedroom', 'door'],
  },
  // to the front, two of them are doors to the balcony
  {
    ...WINDOW,
    bottom: 0.15,
    end: [0.2, 11.58],
    hinge: [0.2, 12.71],
    sensor: ['kitchen', 'window'],
  },
  {
    ...WINDOW,
    bottom: 0.15,
    end: [0.2, 9.07],
    hinge: [0.2, 10.18],
    sensor: ['mrpelzBedroom', 'windowRight'],
  },
  {
    ...WINDOW,
    end: [0.2, 6.25],
    hinge: [0.2, 7.31],
    sensor: ['mrpelzBedroom', 'windowLeft'],
  },
  {
    ...WINDOW,
    end: [0.2, 3.36],
    hinge: [0.2, 4.35],
    sensor: ['tsiaBedroom', 'windowRight'],
  },
  { ...WINDOW, end: [0.2, 1.34], hinge: [0.2, 2.4] },
  // to the back: doors to the balcony, and a window next to them
  {
    ...WINDOW,
    bottom: 0.005,
    end: [12.55, 10.75],
    hinge: [12.55, 9.71],
    sensor: ['office', 'window'],
  },
  { ...WINDOW, bottom: 0.005, end: [12.55, 10.75], hinge: [12.55, 11.79] },
  { ...WINDOW, bottom: 0.005, end: [12.55, 11.79], hinge: [12.55, 12.83] },
];
