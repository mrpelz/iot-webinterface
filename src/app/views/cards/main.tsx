import './main.css';

import { sfEye } from '@bradleyhodges/sfsymbols/sfEye';
import {
  ActionSheet,
  Button,
  Grid,
  Menu,
  Symbol,
  Typography,
  useSizeClass,
  useTextActionsPrevention,
} from '@mrpelz/uikit-ish';
import { FunctionComponent, VNode } from 'preact';
import { useContext, useRef } from 'preact/hooks';

import { AnyObject, getId } from '../../api.js';
import {
  CardLayoutContext,
  EditingContext,
  PageLayoutContext,
  usePageLayout,
  useSectionLayout,
} from '../../hooks/use-card-layout.js';
import { PageObjectContext } from '../../hooks/use-object-name.js';
import { getCardIcon } from '../../icons.js';
import {
  isRoomTracking,
  isTrackedCameras,
  isTrackedHome,
  isTrackedPerson,
  TBuzzer,
  TRGBLight,
} from '../../objects.js';
import { getObjectName } from '../../state/title.js';
import { getName, t } from '../../state/translation.js';
import { Readable } from '../readable.js';
import { BrightnessCard, SwitchCard, TriggerCard } from './actuators.js';
import { ApplianceCard } from './appliance.js';
import { BuzzerCard, RGBCard } from './device-only.js';
import { MediaCard } from './media.js';
import { BinarySensorCard, NumericSensorCard } from './sensors.js';
import { OccupancyCard, SunCard } from './surroundings.js';
import { AutomationCard, OffTimerCard } from './timers.js';
import { CamerasCard, HomeCard, PersonCard } from './tracker.js';

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
// eslint-disable-next-line complexity
const getCard = (object: AnyObject): VNode | null => {
  const key = getId(object);

  if (isRoomTracking(object)) {
    return (
      <OccupancyCard
        key={key}
        tracking={object}
      />
    );
  }

  if (isTrackedCameras(object)) {
    return (
      <CamerasCard
        key={key}
        cameras={object}
      />
    );
  }

  if (isTrackedHome(object)) {
    return (
      <HomeCard
        key={key}
        home={object}
      />
    );
  }

  if (isTrackedPerson(object)) {
    return (
      <PersonCard
        key={key}
        person={object}
      />
    );
  }

  if (!('$' in object)) return null;

  switch (object.$) {
    case 'output':
    case 'outputGrouping':
    case 'scene': {
      return (
        <SwitchCard
          key={key}
          actuator={object}
        />
      );
    }

    case 'led':
    case 'ledGrouping': {
      return (
        <BrightnessCard
          key={key}
          actuator={object}
        />
      );
    }

    case 'triggerElement': {
      return (
        <TriggerCard
          key={key}
          trigger={object}
        />
      );
    }

    case 'offTimer': {
      return (
        <OffTimerCard
          key={key}
          timer={object}
        />
      );
    }

    case 'automatedInputLogic': {
      return (
        <AutomationCard
          key={key}
          automation={object}
        />
      );
    }

    case 'door':
    case 'hmmdMotion':
    case 'input':
    case 'inputGrouping':
    case 'motion':
    case 'window': {
      return (
        <BinarySensorCard
          key={key}
          sensor={object}
        />
      );
    }

    case 'brightness':
    case 'humidity':
    case 'pressure':
    case 'temperature':
    case 'tvoc': {
      return (
        <NumericSensorCard
          key={key}
          sensor={object}
        />
      );
    }

    case 'avr':
    case 'infoscreen':
    case 'projector': {
      return (
        <MediaCard
          key={key}
          device={object}
        />
      );
    }

    case 'dryer':
    case 'washer': {
      return (
        <ApplianceCard
          key={key}
          appliance={object}
        />
      );
    }

    case 'sunElevation': {
      return (
        <SunCard
          key={key}
          sun={object}
        />
      );
    }

    // not in `AnyObject`, as only the test room has them
    case 'buzzer' as typeof object.$: {
      return (
        <BuzzerCard
          key={key}
          buzzer={object as unknown as TBuzzer}
        />
      );
    }

    case 'ledRGB' as typeof object.$: {
      return (
        <RGBCard
          key={key}
          light={object as unknown as TRGBLight}
        />
      );
    }

    default: {
      return null;
    }
  }
};

/** Asks before the order, sizes and hidden cards of a page are given up. */
const ResetButton: FunctionComponent<{ onReset: () => void }> = ({
  onReset,
}) => (
  <ActionSheet.Root>
    <ActionSheet.Trigger
      render={
        <Button.Root
          context="adaptive"
          variant="glass"
        />
      }
    >
      {t(($) => $.reset)}
    </ActionSheet.Trigger>
    <ActionSheet.Popup>
      <ActionSheet.Header>
        <ActionSheet.Title>{t(($) => $.resetCards)}</ActionSheet.Title>
        <ActionSheet.Description>
          {t(($) => $.resetCardsDescription)}
        </ActionSheet.Description>
      </ActionSheet.Header>
      <ActionSheet.Actions>
        <ActionSheet.Action
          variant="destructive"
          onClick={onReset}
        >
          {t(($) => $.reset)}
        </ActionSheet.Action>
      </ActionSheet.Actions>
    </ActionSheet.Popup>
  </ActionSheet.Root>
);

/**
 * A grid of cards, which can be put in order, resized and hidden. Gaps left by
 * wide ones are filled by those after them.
 */
export const Cards: FunctionComponent = ({ children }) => {
  const [isEditing, setEditing] = useContext(EditingContext);
  const pageLayout = usePageLayout();
  const [layout, setLayout] = pageLayout;

  // a long press opens a menu or moves a card, it doesn't select text
  const ref = useRef<HTMLDivElement>(null);
  useTextActionsPrevention(ref);

  return (
    <PageLayoutContext.Provider value={pageLayout}>
      <Grid.Root
        ref={ref}
        dense
        className="cards"
        editing={isEditing}
      >
        {children}
      </Grid.Root>
      <div className="cards-actions">
        {isEditing ? null : (
          <Button.Root
            context="adaptive"
            variant="glass"
            onClick={() => setEditing(true)}
          >
            {t(($) => $.edit)}
          </Button.Root>
        )}
        {layout ? <ResetButton onReset={() => setLayout(undefined)} /> : null}
      </div>
    </PageLayoutContext.Provider>
  );
};

/** A place among the cards, which offers those that were hidden. */
const HiddenCards: FunctionComponent<{
  objects: object[];
  show: (id: string) => void;
}> = ({ objects, show }) => {
  const page = useContext(PageObjectContext);

  return (
    <Menu.Root size={useSizeClass()}>
      <Grid.Spawn
        aria-label={t(($) => $.showHidden)}
        render={
          <Menu.Trigger className="cards-hidden">
            <Symbol icon={sfEye} />
            {objects.length}
          </Menu.Trigger>
        }
      />
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            {objects.map((object) => (
              <Menu.Item
                key={getId(object)}
                onClick={() => show(getId(object))}
              >
                <Menu.Icon>
                  <Symbol icon={getCardIcon(object).icon} />
                </Menu.Icon>
                <Menu.Label>{getObjectName(object, page)}</Menu.Label>
              </Menu.Item>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
};

/** The cards of some objects, what there is no card for is left out. */
export const CardSection: FunctionComponent<{
  /** What they are, a text or a room. */
  i18nKey?: string;
  objects: object[];
}> = ({ i18nKey, objects }) => {
  const [isEditing] = useContext(EditingContext);

  const cards = new Map(
    objects.map((object) => [getId(object), getCard(object as AnyObject)]),
  );
  const withCard = objects.filter((object) => cards.get(getId(object)));

  const layout = useSectionLayout(
    i18nKey ?? 'main',
    withCard.map((object) => getId(object)),
  );
  const { handle, hidden, isChanged, show, shown } = layout;

  if (shown.length === 0 && !(isEditing && hidden.length > 0)) return null;

  return (
    <Grid.Section
      // once it was edited, it stays as it looked then
      dense={!isChanged}
      reorderHandle={handle}
    >
      {i18nKey ? (
        <Grid.Header>
          <Typography
            render={<h2 />}
            textStyle="headline"
          >
            <Readable>{getName(i18nKey)}</Readable>
          </Typography>
        </Grid.Header>
      ) : null}
      <CardLayoutContext.Provider value={layout}>
        {shown.map((id) => cards.get(id))}
      </CardLayoutContext.Provider>
      {isEditing && hidden.length > 0 ? (
        <HiddenCards
          objects={withCard.filter((object) => hidden.includes(getId(object)))}
          show={show}
        />
      ) : null}
    </Grid.Section>
  );
};
