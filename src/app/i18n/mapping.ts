export const roomSorting = [
  'livingRoom',
  'office',
  'kitchen',
  'mrpelzBedroom',
  'mrpelzBathroom',
  'tsiaBedroom',
  'tsiaBathroom',
  'storageRoom',
  'hallway',
  'testRoom',
] as const;

export const actuated = ['lighting'] as const;

export const measuredCategories = {
  airQuality: ['temperature', 'relativeHumidity'],
  airSafety: ['pm025', 'pm10', 'co2', 'tvoc'],
  environmental: ['brightness', 'uvIndex', 'pressure'],
  security: ['motion'],
} as const;

export const kitchenAdjacent$ = [
  'hallway',
  'kitchen',
  'livingRoom',
  'office',
] as const;

export const defaultNumberFormat: Intl.NumberFormatOptions = {
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
  minimumIntegerDigits: 1,
};

export const measuredNumberFormats: Record<string, Intl.NumberFormatOptions> = {
  brightness: defaultNumberFormat,
  co2: {
    ...defaultNumberFormat,
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  },
  hmmdMotion: {
    ...defaultNumberFormat,
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  },
  pm025: defaultNumberFormat,
  pm10: defaultNumberFormat,
  pressure: {
    ...defaultNumberFormat,
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
    useGrouping: false,
  },
  relativeHumidity: defaultNumberFormat,
  temperature: defaultNumberFormat,
  uvIndex: {
    ...defaultNumberFormat,
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  },
};

/**
 * How much something has to change within an hour for its trend to be shown as
 * an arrow at 45°, in the unit it is measured in.
 */
export const trendRanges: Record<string, number> = {
  brightness: 100,
  humidity: 5,
  pressure: 100,
  temperature: 1,
  tvoc: 100,
};
