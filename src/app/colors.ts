/**
 * The colors of lights, by a part of their name in the hierarchy, e.g.
 * `nightstandLedRed`. The first one that fits counts.
 */
const lightColors = [
  [/red|^r$/iu, 'var(--color-ui-system-red)'],
  [/green|^g$/iu, 'var(--color-ui-system-green)'],
  [/blue|^b$/iu, 'var(--color-ui-system-blue)'],
  [/cwhite/iu, 'hsl(200deg 100% 85%)'],
  [/wwhite/iu, 'hsl(30deg 100% 70%)'],
] as const;

/** The light itself, as it's added up on the map. */
const lampColors = [
  [/red|^r$/iu, '#ff2a12'],
  [/green|^g$/iu, '#2aff3c'],
  [/blue|^b$/iu, '#2a4dff'],
  [/cwhite/iu, '#dcecff'],
] as const;

// most lamps are warm white
const defaultLampColor = '#ffd6a1';

export const getLampColor = (name: string): string =>
  lampColors.find(([pattern]) => pattern.test(name))?.[1] ?? defaultLampColor;

const defaultLightColor = 'var(--color-ui-system-yellow)';

export const getLightColor = (name: string): string =>
  lightColors.find(([pattern]) => pattern.test(name))?.[1] ?? defaultLightColor;
