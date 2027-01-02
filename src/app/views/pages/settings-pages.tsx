import { List, Menu } from '@mrpelz/uikit-ish';
import { Fragment, FunctionComponent } from 'preact';

import type { Flags } from '../../../common/types.js';
import {
  RoomName,
  rooms$,
  SettingsPage as Page,
} from '../../state/navigation.js';
import { textSizes } from '../../state/settings.js';
import { t } from '../../state/translation.js';
import {
  cameraStreams,
  getFullStreamName,
  getStreamSources,
  streamKinds,
  streamSources,
} from '../../streams.js';
import { tiles } from '../../tiles.js';
import { flags$ } from '../../util/flags.js';
import { Option, SelectItem } from '../items.js';
import { mapRooms } from './map-rooms.js';
import { ChoiceItem, FlagItem, ResetSection } from './settings-items.js';
import { TileSelection } from './settings-tiles.js';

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
        flag="overlayRooms"
        i18nKey="overlayRooms"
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
  <>
    <TileSelection
      ids={flags$.globalStreams.value ?? []}
      tiles={streamSources}
      onChange={(ids) => {
        // nothing is the default
        flags$.globalStreams.value = ids.length > 0 ? ids : null;
      }}
    />
    <ResetSection flags={['globalStreams']} />
  </>
);

const RotateItem: FunctionComponent = () => (
  <FlagItem
    flag="screensaverRotateMap"
    i18nKey="rotateMap"
  />
);

const RoomItem: FunctionComponent = () => {
  const rooms = (rooms$.value ?? []).filter(({ $ }) => mapRooms[$ as RoomName]);

  return (
    <SelectItem
      i18nKey="room"
      value={flags$.screensaverRoom.value}
      onChange={(value) => {
        flags$.screensaverRoom.value = value;
      }}
    >
      {rooms.map(({ $ }) => (
        <Option
          key={$}
          value={$}
        />
      ))}
    </SelectItem>
  );
};

type ScreensaverContent = Flags['screensaverContent'];

const contents = [
  'map',
  'room',
  'stream',
  'grid',
] as const satisfies readonly ScreensaverContent[];

const StreamItem: FunctionComponent = () => {
  const { value: id } = flags$.screensaverStream;
  const [chosen] = getStreamSources([id]);

  return (
    <SelectItem
      i18nKey="stream"
      label={chosen && getFullStreamName(chosen)}
      value={id}
      onChange={(value) => {
        flags$.screensaverStream.value = value;
      }}
    >
      {streamKinds.map((kind, index) => (
        <Fragment key={kind}>
          {index > 0 ? <Menu.Separator /> : null}
          <Menu.Group>
            <Menu.GroupLabel>{t(($) => $[kind])}</Menu.GroupLabel>
            {streamSources
              .filter((source) => source.kind === kind)
              .map((source) => (
                <Option
                  key={source.id}
                  value={source.id}
                >
                  {getFullStreamName(source)}
                </Option>
              ))}
          </Menu.Group>
        </Fragment>
      ))}
    </SelectItem>
  );
};

/** What belongs to the chosen content. */
const ContentItems: FunctionComponent = () => {
  switch (flags$.screensaverContent.value) {
    case 'room': {
      return (
        <>
          <RoomItem />
          <RotateItem />
        </>
      );
    }
    case 'stream': {
      return <StreamItem />;
    }
    case 'grid': {
      return null;
    }
    default: {
      return <RotateItem />;
    }
  }
};

// all but whether there is one at all
const screensaverFlags = [
  'screensaverClock',
  'screensaverContent',
  'screensaverGrid',
  'screensaverRoom',
  'screensaverRotateMap',
  'screensaverStream',
] as const;

const Screensaver: FunctionComponent = () => {
  const { value: isEnabled } = flags$.screensaverEnable;
  const { value: content } = flags$.screensaverContent;

  return (
    <>
      <List.Section>
        <List.Group>
          <FlagItem
            flag="screensaverEnable"
            i18nKey="enableScreensaver"
          />
          {isEnabled ? (
            <>
              <FlagItem
                flag="screensaverClock"
                i18nKey="showClock"
              />
              <SelectItem
                i18nKey="content"
                value={content}
                onChange={(value) => {
                  flags$.screensaverContent.value = value as ScreensaverContent;
                }}
              >
                {contents.map((value) => (
                  <Option
                    key={value}
                    value={value}
                  />
                ))}
              </SelectItem>
              <ContentItems />
            </>
          ) : null}
        </List.Group>
      </List.Section>
      {isEnabled && content === 'grid' ? (
        <TileSelection
          ids={flags$.screensaverGrid.value ?? cameraStreams}
          tiles={tiles}
          clock={{
            isShown: flags$.screensaverClock.value,
            onChange: (isShown) => {
              flags$.screensaverClock.value = isShown;
            },
          }}
          onChange={(ids) => {
            flags$.screensaverGrid.value = ids;
          }}
        />
      ) : null}
      {isEnabled ? <ResetSection flags={screensaverFlags} /> : null}
    </>
  );
};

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
