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

const defaultLightColor = 'var(--color-ui-system-yellow)';

export const getLightColor = (name: string): string =>
  lightColors.find(([pattern]) => pattern.test(name))?.[1] ?? defaultLightColor;
