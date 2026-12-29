import type { RoomName } from '../../state/navigation.js';

/** In m. */
export type Point = readonly [x: number, y: number];

/**
 * A room in the model: `x` to the right, `y` to the back. There, the floor is
 * at 0.
 */
export type MapRoom = {
  /** Parts of it, by the names the tracker has for them. */
  areas?: Record<string, readonly Point[]>;
  /** Along the inner side of its walls, corner by corner. */
  outline: readonly Point[];
  /**
   * From where to where the room goes in the floor plan of the tracker, whose
   * `y` is to the front. That is all there is to connect both: where someone is
   * in one is as far across the room in the other.
   */
  tracked: { max: Point; min: Point };
};

/** What is outside, up to its walls (see `add-outside.js`). */
export const outside = [
  // the balcony
  { max: [14.44, 13.43], min: [12.8, 9.38] },
  // the terrace
  { max: [-0.01, 13.57], min: [-2.39, 0.35] },
] as const;

/** Where there is no wall between two rooms, they share an edge. */
export const mapRooms: Partial<Record<RoomName, MapRoom>> = {
  hallway: {
    areas: {
      entryway: [
        [3.56, 2.86],
        [4.76, 2.86],
        [4.76, 1.63],
        [5.26, 1.63],
        [5.26, 0.3],
        [3.56, 0.3],
      ],
    },
    outline: [
      [3.56, 9.17],
      [4.76, 9.17],
      [4.76, 1.63],
      [5.26, 1.63],
      [5.26, 0.3],
      [3.56, 0.3],
    ],
    tracked: { max: [7.73, 13.4], min: [6.02, 4.45] },
  },
  kitchen: {
    outline: [
      [0.4, 10.3],
      [2.93, 10.3],
      [2.93, 10.93],
      [3.56, 10.93],
      [3.56, 12.69],
      [3.17, 12.69],
      [3.17, 13.31],
      [0.4, 13.31],
    ],
    tracked: { max: [6.02, 3.3], min: [2.83, 0.26] },
  },
  livingRoom: {
    areas: {
      couch: [
        [5.65, 10.95],
        [5.6, 10.11],
        [5.57, 9.18],
        [6.24, 9.18],
        [7.04, 9.18],
        [7.71, 9.18],
        [8.51, 9.18],
        [8.53, 9.83],
        [8.48, 10.67],
        [7.54, 10.64],
        [7.49, 10.95],
        [6.52, 10.96],
      ],
    },
    outline: [
      [8.64, 13.31],
      [8.64, 9.17],
      [3.56, 9.17],
      [3.56, 13.31],
    ],
    tracked: { max: [11.15, 4.46], min: [6, 0.26] },
  },
  mrpelzBathroom: {
    outline: [
      [5.33, 7.44],
      [6.75, 7.44],
      [6.75, 4.84],
      [4.88, 4.84],
      [4.88, 6.42],
      [5.33, 6.42],
    ],
    tracked: { max: [9.24, 8.81], min: [7.34, 6.19] },
  },
  mrpelzBedroom: {
    outline: [
      [0.4, 10.19],
      [3.45, 10.19],
      [3.45, 4.84],
      [0.4, 4.84],
    ],
    tracked: { max: [5.9, 8.82], min: [2.82, 3.41] },
  },
  office: {
    areas: {
      mrpelzDesk: [
        [11.33, 9.17],
        [11.25, 10.67],
        [9.81, 10.69],
        [9.86, 9.17],
      ],
    },
    outline: [
      [8.64, 13.31],
      [12.39, 13.31],
      [12.39, 12.84],
      [12.58, 12.84],
      [12.58, 9.71],
      [12.39, 9.71],
      [12.39, 9.17],
      [8.64, 9.17],
    ],
    tracked: { max: [15.12, 4.45], min: [11.14, 0.26] },
  },
  storageRoom: {
    outline: [
      [4.88, 8.73],
      [6.75, 8.73],
      [6.75, 7.59],
      [4.88, 7.59],
    ],
    tracked: { max: [9.24, 6.04], min: [7.34, 4.95] },
  },
  tsiaBathroom: {
    outline: [
      [4.88, 4.26],
      [6.75, 4.26],
      [6.75, 1.96],
      [4.88, 1.96],
    ],
    tracked: { max: [9.24, 11.65], min: [7.34, 9.41] },
  },
  tsiaBedroom: {
    outline: [
      [0.4, 4.54],
      [3.45, 4.54],
      [3.45, 0.3],
      [0.4, 0.3],
    ],
    tracked: { max: [5.91, 13.4], min: [2.83, 9.11] },
  },
};

type Extent = MapRoom['tracked'];

const getExtent = (points: readonly Point[]): Extent => {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);

  return {
    max: [Math.max(...xs), Math.max(...ys)],
    min: [Math.min(...xs), Math.min(...ys)],
  };
};

/** Where something in a room is in the model, from where the tracker sees it. */
export const getPlace = (
  { outline, tracked }: MapRoom,
  { x, y }: { x: number; y: number },
): Point => {
  const { max, min } = getExtent(outline);

  // how far across the room, from 0 to 1
  const right = (x - tracked.min[0]) / (tracked.max[0] - tracked.min[0]);
  const front = (y - tracked.min[1]) / (tracked.max[1] - tracked.min[1]);

  return [
    min[0] + right * (max[0] - min[0]),
    max[1] - front * (max[1] - min[1]),
  ];
};

export const getCenter = ({ outline }: MapRoom): Point => {
  const { max, min } = getExtent(outline);

  return [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2];
};
