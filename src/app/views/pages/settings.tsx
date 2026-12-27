import { sfChevronUpChevronDown } from '@bradleyhodges/sfsymbols/sfChevronUpChevronDown';
import {
  Button,
  forwardClick,
  List,
  Menu,
  Switch,
  Symbol,
  TextField,
  useSizeClass,
} from '@mrpelz/uikit-ish';
import { FunctionComponent, InputHTMLAttributes } from 'preact';
import { useId } from 'preact/hooks';

import type { Flags } from '../../../common/types.js';
import { I18nKey, I18nLanguage, i18nLanguages } from '../../i18n/main.js';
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
import { Theme, themes } from '../../state/theme.js';
import { swProxy } from '../../sw.js';
import { clear, flags$ } from '../../util/flags.js';
import { baseUrl } from '../../util/path.js';
import { Translation } from '../translation.js';

const AUTO = 'auto';

type BooleanFlag = {
  [K in keyof Flags]: Flags[K] extends boolean ? K : never;
}[keyof Flags];

const SwitchItem: FunctionComponent<{
  flag: BooleanFlag;
  label: I18nKey;
}> = ({ flag, label }) => {
  const id = useId();

  return (
    <List.Item onClick={forwardClick('[role=switch]')}>
      <List.Content>
        <List.Title id={id}>
          <Translation
            capitalize
            i18nKey={label}
          />
        </List.Title>
      </List.Content>
      <List.Trailing>
        <Switch.Root
          aria-labelledby={id}
          checked={flags$[flag].value}
          onCheckedChange={(checked) => {
            flags$[flag].value = checked;
          }}
        >
          <Switch.Thumb />
        </Switch.Root>
      </List.Trailing>
    </List.Item>
  );
};

const Option: FunctionComponent<{ value: string }> = ({ value }) => (
  <Menu.RadioItem
    closeOnClick
    value={value}
  >
    <Menu.RadioItemIndicator />
    <Menu.Label>
      <Translation
        capitalize
        i18nKey={value}
      />
    </Menu.Label>
  </Menu.RadioItem>
);

// `children` are the `Option`s
const SelectItem: FunctionComponent<{
  disabled?: boolean;
  label: I18nKey;
  onChange: (value: string) => void;
  value?: string;
}> = ({ children, disabled = false, label, onChange, value }) => {
  const id = useId();
  const size = useSizeClass();

  return (
    <List.Item onClick={forwardClick('[aria-haspopup=menu]')}>
      <List.Content>
        <List.Title id={id}>
          <Translation
            capitalize
            i18nKey={label}
          />
        </List.Title>
      </List.Content>
      <List.Trailing>
        <Menu.Root size={size}>
          <Menu.Trigger
            aria-describedby={id}
            disabled={disabled}
            render={<Button.Root variant="borderless" />}
          >
            <Translation
              capitalize
              i18nKey={value}
            />
            <Button.Icon>
              <Symbol icon={sfChevronUpChevronDown} />
            </Button.Icon>
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner align="end">
              <Menu.Popup>
                <Menu.RadioGroup
                  value={value}
                  onValueChange={onChange}
                >
                  {children}
                </Menu.RadioGroup>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      </List.Trailing>
    </List.Item>
  );
};

// `onChange` is called when leaving the field, not for each character
const TextItem: FunctionComponent<
  Pick<InputHTMLAttributes, 'inputMode' | 'placeholder' | 'type'> & {
    label: I18nKey;
    onChange: (value: string) => void;
    unit?: string;
    value: number | string | null;
  }
> = ({ label, onChange, unit, value, ...inputProps }) => (
  <TextField.Root render={<List.Item />}>
    <List.Content>
      <TextField.Label>
        <Translation
          capitalize
          i18nKey={label}
        />
      </TextField.Label>
    </List.Content>
    <List.Trailing>
      <TextField.Control
        {...inputProps}
        key={value}
        defaultValue={value ?? ''}
        onBlur={({ currentTarget }) => onChange(currentTarget.value.trim())}
      />
      {unit ? <List.Detail>{unit}</List.Detail> : null}
    </List.Trailing>
  </TextField.Root>
);

const ButtonItem: FunctionComponent<{
  destructive?: boolean;
  onClick: () => void;
}> = ({ children, destructive = false, onClick }) => (
  <List.Item>
    <List.Content>
      <List.Button
        destructive={destructive}
        onClick={onClick}
      >
        {children}
      </List.Button>
    </List.Content>
  </List.Item>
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
          label="home"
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
          label="building"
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
          label="startPage"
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
        <SwitchItem
          flag="hallwayStreamEnable"
          label="enableHallwayStream"
        />
      </List.Group>
    </List.Section>
  );
};

const AppearanceSection: FunctionComponent = () => (
  <List.Section>
    <List.Group>
      <SelectItem
        label="theme"
        value={flags$.theme.value ?? AUTO}
        onChange={(value) => {
          flags$.theme.value = value === AUTO ? null : (value as Theme);
        }}
      >
        <Option value={AUTO} />
        {themes.map((theme) => (
          <Option
            key={theme}
            value={theme}
          />
        ))}
      </SelectItem>
      <SelectItem
        label="language"
        value={flags$.language.value ?? AUTO}
        onChange={(value) => {
          flags$.language.value =
            value === AUTO ? null : (value as I18nLanguage);
        }}
      >
        <Option value={AUTO} />
        {i18nLanguages.map((language) => (
          <Option
            key={language}
            value={language}
          />
        ))}
      </SelectItem>
      <SwitchItem
        flag="absoluteTimes"
        label="absoluteTimes"
      />
    </List.Group>
  </List.Section>
);

const ScreensaverSection: FunctionComponent = () => {
  const { value: inactivityTimeout } = flags$.inactivityTimeout;

  return (
    <List.Section>
      <List.Group>
        <TextItem
          inputMode="numeric"
          label="inactivityTimeout"
          placeholder="0"
          unit="s"
          value={inactivityTimeout && inactivityTimeout / 1000}
          onChange={(value) => {
            const seconds = Number.parseInt(value, 10);
            flags$.inactivityTimeout.value =
              seconds >= 10 ? seconds * 1000 : null;
          }}
        />
        <SwitchItem
          flag="screensaverEnable"
          label="enableScreensaver"
        />
        <List.CollapsibleRoot open={flags$.screensaverEnable.value}>
          <List.CollapsiblePanel>
            <SwitchItem
              flag="screensaverRandomizePosition"
              label="randomizeScreensaverPosition"
            />
          </List.CollapsiblePanel>
        </List.CollapsibleRoot>
      </List.Group>
    </List.Section>
  );
};

const DebugSection: FunctionComponent = () => (
  <List.Section>
    <List.Group>
      <SwitchItem
        flag="debug"
        label="debug"
      />
      <TextItem
        label="apiBaseUrl"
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
      <SwitchItem
        flag="updateUnattended"
        label="updateUnattended"
      />
      <TextItem
        inputMode="numeric"
        label="updateCheckInterval"
        placeholder="0"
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
    <AppearanceSection />
    <ScreensaverSection />
    <DebugSection />
    <UpdateSection />
    <ActionSections />
  </List.Root>
);
