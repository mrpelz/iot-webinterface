import { serialized } from '../api.js';
import { sunIcons } from '../icons.js';
import { TSun } from '../objects.js';
import { useTypedEmitter } from './use-api.js';

/**
 * Where the sun is, in degrees: how far above the horizon (what that is called
 * is its `phase`), and in which direction, clockwise from the north.
 */
export const useSun = (
  sun: TSun,
): {
  azimuth?: number | null;
  elevation?: number | null;
  phase: keyof typeof sunIcons;
} => {
  const { value: azimuth } = useTypedEmitter(serialized(sun.azimuth));
  const { value: elevation } = useTypedEmitter(serialized(sun.main));
  const { value: isDay } = useTypedEmitter(serialized(sun.isDay));
  const { value: isCivil } = useTypedEmitter(serialized(sun.isCivilTwilight));
  const { value: isNautical } = useTypedEmitter(
    serialized(sun.isNauticalTwilight),
  );
  const { value: isAstronomical } = useTypedEmitter(
    serialized(sun.isAstronomicalTwilight),
  );

  const phase = (() => {
    if (isDay) return 'day';
    if (isCivil) return 'civilTwilight';
    if (isNautical) return 'nauticalTwilight';
    if (isAstronomical) return 'astronomicalTwilight';

    return 'night';
  })();

  return { azimuth, elevation, phase };
};
