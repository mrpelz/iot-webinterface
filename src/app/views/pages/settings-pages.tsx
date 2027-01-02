import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { SettingsPage as Page } from '../../state/navigation.js';
import { textSizes } from '../../state/settings.js';
import { flags$ } from '../../util/flags.js';
import { ChoiceItem, FlagItem } from './settings-items.js';
import { StreamSelection } from './settings-streams.js';

const Accessibility: FunctionComponent = () => (
  <List.Section>
    <List.Group>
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

/** What is drawn on the pictures of the tracker. */
const StreamOverlays: FunctionComponent = () => (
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

/** The streams on “Global”, one of them or a carousel. */
const GlobalStreams: FunctionComponent = () => (
  <StreamSelection
    ids={flags$.globalStreams.value ?? []}
    onChange={(ids) => {
      flags$.globalStreams.value = ids;
    }}
  />
);

const Screensaver: FunctionComponent = () => (
  <List.Section>
    <List.Group>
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

const pages = {
  accessibility: Accessibility,
  globalStreams: GlobalStreams,
  screensaver: Screensaver,
  streamOverlays: StreamOverlays,
} satisfies Record<Page, FunctionComponent>;

/** A part of the settings with a page of its own. */
export const SettingsPage: FunctionComponent<{ page: Page }> = ({ page }) => {
  const Content = pages[page];

  return (
    <List.Root>
      <Content />
    </List.Root>
  );
};
