import { List, Menu } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import type { Flags } from '../../../common/types.js';
import { TextKey } from '../../i18n/main.js';
import { t } from '../../state/translation.js';
import { areChanged, flags$, resetFlags } from '../../util/flags.js';
import { ButtonItem, Option, SelectItem, SwitchItem } from '../items.js';

/** Nothing is chosen. */
export const AUTO = 'auto';

type BooleanFlag = {
  [K in keyof Flags]: Flags[K] extends boolean ? K : never;
}[keyof Flags];

export const FlagItem: FunctionComponent<{
  flag: BooleanFlag;
  i18nKey: TextKey;
}> = ({ flag, i18nKey }) => (
  <SwitchItem
    i18nKey={i18nKey}
    isOn={flags$[flag].value}
    onChange={(isOn) => {
      flags$[flag].value = isOn;
    }}
  />
);

type TextFlag =
  | 'contrast'
  | 'motionEffects'
  | 'streamTransport'
  | 'textSize'
  | 'theme'
  | 'transparency';

/** As the system has it, unless something else is chosen. */
export const ChoiceItem: FunctionComponent<{
  choices: readonly TextKey[];
  flag: TextFlag;
}> = ({ choices, flag }) => (
  <SelectItem
    i18nKey={flag}
    value={flags$[flag].value ?? AUTO}
    onChange={(value) => {
      flags$[flag].value = value === AUTO ? null : value;
    }}
  >
    <Option value={AUTO} />
    <Menu.Separator />
    {choices.map((choice) => (
      <Option
        key={choice}
        value={choice}
      />
    ))}
  </SelectItem>
);

/** Sets everything on a page back, as long as there is something to be. */
export const ResetSection: FunctionComponent<{
  flags: readonly (keyof Flags)[];
}> = ({ flags }) =>
  areChanged(flags) ? (
    <List.Section>
      <List.Group>
        <ButtonItem onClick={() => resetFlags(flags)}>
          {t(($) => $.resetToDefault)}
        </ButtonItem>
      </List.Group>
    </List.Section>
  ) : null;
