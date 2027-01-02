import './main.css';

import { Grid, Typography, useTextActionsPrevention } from '@mrpelz/uikit-ish';
import { createContext, FunctionComponent, VNode } from 'preact';
import { useContext, useId, useRef } from 'preact/hooks';

import { AnyObject, getId } from '../../api.js';
import {
  CardLayoutContext,
  EditingContext,
  useCardsPresence,
  useSectionLayout,
} from '../../hooks/use-card-layout.js';
import {
  isTrackedCameras,
  isTrackedHome,
  isTrackedPerson,
  TBuzzer,
  TRGBLight,
} from '../../objects.js';
import { getName } from '../../state/translation.js';
import { Readable } from '../readable.js';
import { BrightnessCard, SwitchCard, TriggerCard } from './actuators.js';
import { ApplianceCard } from './appliance.js';
import { BuzzerCard, RGBCard } from './device-only.js';
import { AddMenu, Gap } from './gaps.js';
import { MediaCard } from './media.js';
import { BinarySensorCard, NumericSensorCard } from './sensors.js';
import { OccupancyCard, SunCard } from './surroundings.js';
import { AutomationCard, OffTimerCard } from './timers.js';
import { DishwasherCard, TrackedDoorCard } from './tracked.js';
import { CamerasCard, HomeCard, PersonCard } from './tracker.js';

// eslint-disable-next-line complexity
const getCard = (object: AnyObject): VNode | null => {
  const key = getId(object);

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

    case 'dishwasher': {
      return (
        <DishwasherCard
          key={key}
          dishwasher={object}
        />
      );
    }

    case 'trackedDoor': {
      return (
        <TrackedDoorCard
          key={key}
          door={object}
        />
      );
    }

    case 'trackedRoom':
    case 'trackedSubarea': {
      return (
        <OccupancyCard
          key={key}
          tracking={object}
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

/**
 * A grid of cards, which can be put in order, resized and hidden. Gaps left by
 * wide ones are filled by those after them.
 */
export const Cards: FunctionComponent = ({ children }) => {
  const { isEditing } = useContext(EditingContext);
  useCardsPresence();

  // a long press opens a menu or moves a card, it doesn't select text
  const ref = useRef<HTMLDivElement>(null);
  useTextActionsPrevention(ref);

  return (
    <Grid.Root
      ref={ref}
      dense
      className="cards"
      editing={isEditing}
    >
      {children}
    </Grid.Root>
  );
};

/** What there are cards of already, right above some details. */
export const ShownCardsContext = createContext<readonly object[]>([]);

/** The cards of some objects, what there is no card for is left out. */
export const CardSection: FunctionComponent<{
  /** What they are, a text or a room. */
  i18nKey?: string;
  objects: object[];
}> = ({ i18nKey, objects }) => {
  const { isEditing } = useContext(EditingContext);
  const shownBefore = useContext(ShownCardsContext);
  const titleId = useId();

  const cards = new Map(
    objects.map((object) => [getId(object), getCard(object as AnyObject)]),
  );
  const withCard = objects.filter(
    (object) => cards.get(getId(object)) && !shownBefore.includes(object),
  );

  const layout = useSectionLayout(
    i18nKey ?? 'main',
    withCard.map((object) => getId(object)),
  );
  const { addGap, handle, hidden, isChanged, show, shown } = layout;

  // gaps don't count
  const isEmpty = shown.every((id) => !cards.has(id));
  if (isEmpty && !(isEditing && hidden.length > 0)) return null;

  return (
    <Grid.Section
      aria-labelledby={i18nKey ? titleId : undefined}
      // once it was edited, it stays as it looked then
      dense={!isChanged}
      reorderHandle={handle}
    >
      {i18nKey || isEditing ? (
        <Grid.Header className="cards-header">
          {i18nKey ? (
            <Typography
              id={titleId}
              render={<h2 />}
              textStyle="headline"
            >
              <Readable>{getName(i18nKey)}</Readable>
            </Typography>
          ) : null}
          {isEditing ? (
            <AddMenu
              hidden={withCard.filter((object) =>
                hidden.includes(getId(object)),
              )}
              onAdd={addGap}
              onShow={show}
            />
          ) : null}
        </Grid.Header>
      ) : null}
      <CardLayoutContext.Provider value={layout}>
        {shown.map(
          (id) =>
            cards.get(id) ?? (
              <Gap
                key={id}
                id={id}
              />
            ),
        )}
      </CardLayoutContext.Provider>
    </Grid.Section>
  );
};
