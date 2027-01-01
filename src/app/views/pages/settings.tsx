import { List, Menu } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import type { Flags } from '../../../common/types.js';
import { Language, languages, TextKey } from '../../i18n/main.js';
import { api } from '../../main.js';
import {
  building$,
  buildings$,
  home$,
  homes$,
  rooms$,
  setBuildingName,
  setHomeName,
  staticPages,
} from '../../state/navigation.js';
import { textSizes } from '../../state/settings.js';
import { themes } from '../../state/theme.js';
import { language$ } from '../../state/translation.js';
import { swProxy } from '../../sw.js';
import { clear, flags$ } from '../../util/flags.js';
import { baseUrl } from '../../util/path.js';
import {
  ButtonItem,
  Option,
  SelectItem,
  SwitchItem,
  TextItem,
} from '../items.js';

const AUTO = 'auto';

type BooleanFlag = {
  [K in keyof Flags]: Flags[K] extends boolean ? K : never;
}[keyof Flags];

const FlagItem: FunctionComponent<{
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

const NavigationSection: FunctionComponent = () => {
  const homes = homes$.value ?? [];
  const buildings = buildings$.value ?? [];
  const rooms = rooms$.value ?? [];

  return (
    <List.Section>
      <List.Group>
        <SelectItem
          disabled={homes.length <= 1}
          i18nKey="home"
          value={home$.value?.$}
          onChange={setHomeName}
        >
          {homes.map(({ $ }) => (
            <Option
              key={$}
              value={$}
            />
          ))}
        </SelectItem>
        <SelectItem
          disabled={buildings.length <= 1}
          i18nKey="building"
          value={building$.value?.$}
          onChange={setBuildingName}
        >
          {buildings.map(({ $ }) => (
            <Option
              key={$}
              value={$}
            />
          ))}
        </SelectItem>
        <SelectItem
          i18nKey="startPage"
          value={flags$.startPage.value ?? AUTO}
          onChange={(value) => {
            flags$.startPage.value = value === AUTO ? null : value;
          }}
        >
          <Option value={AUTO} />
          <Menu.Separator />
          {staticPages.map((page) => (
            <Option
              key={page}
              value={page}
            />
          ))}
          <Menu.Separator />
          {rooms.map(({ $ }) => (
            <Option
              key={$}
              value={$}
            />
          ))}
        </SelectItem>
        <FlagItem
          flag="hallwayStreamEnable"
          i18nKey="enableCameras"
        />
      </List.Group>
    </List.Section>
  );
};

/** What is drawn on the pictures of the tracker. */
const OverlaySection: FunctionComponent = () => (
  <List.Section>
    <List.Group>
      <FlagItem
        flag="overlayPeople"
        i18nKey="overlayPeople"
      />
      {flags$.overlayPeople.value ? (
        <FlagItem
          flag="overlayDetails"
          i18nKey="overlayDetails"
        />
      ) : null}
      <FlagItem
        flag="overlayTrails"
        i18nKey="overlayTrails"
      />
      <FlagItem
        flag="overlayDoors"
        i18nKey="overlayDoors"
      />
      <FlagItem
        flag="overlayDevices"
        i18nKey="overlayDevices"
      />
      <FlagItem
        flag="overlayDetection"
        i18nKey="overlayDetection"
      />
    </List.Group>
  </List.Section>
);

type TextFlag =
  'contrast' | 'motionEffects' | 'textSize' | 'theme' | 'transparency';

/** As the system has it, unless something else is chosen. */
const ChoiceItem: FunctionComponent<{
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

const AppearanceSection: FunctionComponent = () => (
  <List.Section>
    <List.Group>
      <ChoiceItem
        choices={themes}
        flag="theme"
      />
      <ChoiceItem
        choices={textSizes}
        flag="textSize"
      />
      <FlagItem
        flag="boldText"
        i18nKey="boldText"
      />
      <ChoiceItem
        choices={['standard', 'increased']}
        flag="contrast"
      />
      <ChoiceItem
        choices={['full', 'reduced', 'solidHeaders']}
        flag="transparency"
      />
      <ChoiceItem
        choices={['full', 'reduced']}
        flag="motionEffects"
      />
      <FlagItem
        flag="differentiateWithoutColor"
        i18nKey="differentiateWithoutColor"
      />
    </List.Group>
  </List.Section>
);

// where one of the languages is spoken
const regions = ['AT', 'AU', 'CA', 'CH', 'DE', 'GB', 'IE', 'NZ', 'US'] as const;

const LanguageSection: FunctionComponent = () => {
  const { value: region } = flags$.region;

  const names = new Intl.DisplayNames(language$.value, { type: 'region' });

  return (
    <List.Section>
      <List.Group>
        <SelectItem
          i18nKey="language"
          value={flags$.language.value ?? AUTO}
          onChange={(value) => {
            flags$.language.value = value === AUTO ? null : (value as Language);
          }}
        >
          <Option value={AUTO} />
          <Menu.Separator />
          {languages.map((language) => (
            <Option
              key={language}
              value={language}
            />
          ))}
        </SelectItem>
        <SelectItem
          i18nKey="region"
          label={region ? names.of(region) : undefined}
          value={region ?? AUTO}
          onChange={(value) => {
            flags$.region.value = value === AUTO ? null : value;
          }}
        >
          <Option value={AUTO} />
          <Menu.Separator />
          {regions.map((code) => (
            <Option
              key={code}
              value={code}
            >
              {names.of(code)}
            </Option>
          ))}
        </SelectItem>
        <FlagItem
          flag="absoluteTimes"
          i18nKey="absoluteTimes"
        />
      </List.Group>
    </List.Section>
  );
};

const ScreensaverSection: FunctionComponent = () => {
  const { value: inactivityTimeout } = flags$.inactivityTimeout;

  return (
    <List.Section>
      <List.Group>
        <TextItem
          i18nKey="inactivityTimeout"
          inputMode="numeric"
          placeholder="0"
          unit="s"
          value={inactivityTimeout && inactivityTimeout / 1000}
          onChange={(value) => {
            const seconds = Number.parseInt(value, 10);
            flags$.inactivityTimeout.value =
              seconds > 0 ? Math.max(seconds, 10) * 1000 : null;
          }}
        />
        <FlagItem
          flag="screensaverEnable"
          i18nKey="enableScreensaver"
        />
        {flags$.screensaverEnable.value ? (
          <FlagItem
            flag="screensaverRotateMap"
            i18nKey="rotateMap"
          />
        ) : null}
      </List.Group>
    </List.Section>
  );
};

const DebugSection: FunctionComponent = () => (
  <List.Section>
    <List.Group>
      <FlagItem
        flag="debug"
        i18nKey="debug"
      />
      <TextItem
        i18nKey="apiBaseUrl"
        placeholder={baseUrl.href}
        type="url"
        value={flags$.apiBaseUrl.value}
        onChange={(value) => {
          flags$.apiBaseUrl.value = URL.canParse(value)
            ? new URL(value).href
            : null;
        }}
      />
    </List.Group>
  </List.Section>
);

const UpdateSection: FunctionComponent = () => (
  <List.Section>
    <List.Group>
      <FlagItem
        flag="updateUnattended"
        i18nKey="updateUnattended"
      />
      <TextItem
        i18nKey="updateCheckInterval"
        inputMode="numeric"
        placeholder="0"
        unit="ms"
        value={flags$.updateCheckInterval.value}
        onChange={(value) => {
          flags$.updateCheckInterval.value = Number.parseInt(value, 10) || null;
        }}
      />
    </List.Group>
  </List.Section>
);

const ActionSections: FunctionComponent = () => (
  <>
    <List.Section>
      <List.Group>
        <ButtonItem onClick={() => swProxy?.removeRegistration()}>
          update
        </ButtonItem>
        <ButtonItem
          onClick={() => (swProxy ? swProxy.reload() : location.reload())}
        >
          reload
        </ButtonItem>
        <ButtonItem
          destructive
          onClick={() => {
            localStorage.clear();
            clear();
            api.clearStores();
          }}
        >
          reset local storage
        </ButtonItem>
      </List.Group>
    </List.Section>
    <List.Section>
      <List.Group>
        <ButtonItem
          onClick={() =>
            swProxy?.showNotification('test', { requireInteraction: true })
          }
        >
          test notification
        </ButtonItem>
        <ButtonItem onClick={() => swProxy?.clearNotifications()}>
          remove notifications
        </ButtonItem>
      </List.Group>
    </List.Section>
  </>
);

export const Settings: FunctionComponent = () => (
  <List.Root>
    <NavigationSection />
    <OverlaySection />
    <AppearanceSection />
    <LanguageSection />
    <ScreensaverSection />
    <DebugSection />
    <UpdateSection />
    <ActionSections />
  </List.Root>
);
