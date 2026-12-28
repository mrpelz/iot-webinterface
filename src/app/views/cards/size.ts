import { GridSize } from '@mrpelz/uikit-ish';

// what `Card.Title` is set in
const FONT = '500 15px -apple-system, system-ui, sans-serif';

// the room it has in each on a phone
const sizes: readonly [size: GridSize, titleWidth: number][] = [
  ['1x1', 82],
  ['2x1', 200],
  ['3x1', 320],
];

const context = document.createElement('canvas').getContext('2d');

const getWidth = (text: string) => {
  if (!context) return 0;
  context.font = FONT;

  return context.measureText(text).width;
};

/** Whether a title fits without being cut off, or one of its words broken. */
const isFitting = (title: string, width: number, lines: number): boolean => {
  let line = '';
  let count = 1;

  // a line can also end after a hyphen
  for (const word of title.split(/(?<=[\s-])/u)) {
    if (getWidth(word.trim()) > width) return false;

    if (line && getWidth(`${line}${word}`.trim()) > width) {
      line = '';
      count += 1;
    }

    line += word;
  }

  return count <= lines;
};

/** The narrowest size a title fits into, from a card's own default on. */
export const getFittingSize = (
  title: string,
  defaultSize: GridSize,
  supportedSizes: readonly GridSize[],
  lines: number,
): GridSize => {
  const start = sizes.findIndex(([size]) => size === defaultSize);
  if (start === -1) return defaultSize;

  const candidates = sizes
    .slice(start)
    .filter(([size]) => supportedSizes.includes(size));

  const [size = defaultSize] =
    candidates.find(([, width]) => isFitting(title, width, lines)) ??
    candidates.at(-1) ??
    [];

  return size;
};
