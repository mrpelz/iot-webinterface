import { SettingsValues, TextSize } from '@mrpelz/uikit-ish';
import { computed } from '@preact/signals';

import { flags$ } from '../util/flags.js';
import { theme$ } from './theme.js';
import { country$, language$, locale$ } from './translation.js';

export const textSizes = [
  'xSmall',
  'small',
  'medium',
  'large',
  'xLarge',
  'xxLarge',
  'xxxLarge',
  'ax1',
  'ax2',
  'ax3',
  'ax4',
  'ax5',
] as const satisfies readonly TextSize[];

// what can be chosen in the settings, and what it is for uikit-ish

export const contrasts = {
  increased: 'more',
  standard: 'standard',
} as const satisfies Record<string, SettingsValues['contrast']>;

export const motions = {
  full: false,
  reduced: true,
} as const satisfies Record<string, SettingsValues['reducedMotion']>;

export const transparencies = {
  full: false,
  reduced: true,
  solidHeaders: 'solidHeaders',
} as const satisfies Record<string, SettingsValues['reducedTransparency']>;

const getChosen = <T extends object>(
  choices: T,
  choice: string | null,
): T[keyof T] | undefined => choices[choice as keyof T];

/** For uikit-ish: what is `undefined`, is as the system has it. */
export const settings$ = computed<Partial<SettingsValues>>(() => ({
  boldText: flags$.boldText.value,
  colorScheme: theme$.value,
  contrast: getChosen(contrasts, flags$.contrast.value),
  differentiateWithoutColor: flags$.differentiateWithoutColor.value,
  languages: [language$.value],
  locale: locale$.value,
  reducedMotion: getChosen(motions, flags$.motionEffects.value),
  reducedTransparency: getChosen(transparencies, flags$.transparency.value),
  region: country$.value ?? undefined,
  textSize: textSizes.find((size) => size === flags$.textSize.value),
}));
