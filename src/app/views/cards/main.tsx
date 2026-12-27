import './main.css';

import { Grid, Typography } from '@mrpelz/uikit-ish';
import { FunctionComponent, VNode } from 'preact';

import { AnyObject, getId } from '../../api.js';
import { isRoomTracking, TBuzzer, TRGBLight } from '../../objects.js';
import { Readable } from '../readable.js';
import { Translation } from '../translation.js';
import { BrightnessCard, SwitchCard, TriggerCard } from './actuators.js';
import { ApplianceCard } from './appliance.js';
import { BuzzerCard, RGBCard } from './device-only.js';
import { MediaCard } from './media.js';
import { BinarySensorCard, NumericSensorCard } from './sensors.js';
import { OccupancyCard, SunCard } from './surroundings.js';
import { AutomationCard, OffTimerCard } from './timers.js';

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

/** A grid of cards. Gaps left by wide ones are filled by those after them. */
export const Cards: FunctionComponent = ({ children }) => (
  <Grid.Root
    dense
    className="cards"
  >
    {children}
  </Grid.Root>
);

/** The cards of some objects, what there is no card for is left out. */
export const CardSection: FunctionComponent<{
  i18nKey?: string;
  objects: object[];
}> = ({ i18nKey, objects }) => {
  const cards = objects
    .map((object) => getCard(object as AnyObject))
    .filter(Boolean);

  if (cards.length === 0) return null;

  return (
    <Grid.Section>
      {i18nKey ? (
        <Grid.Header>
          <Typography
            render={<h2 />}
            textStyle="headline"
          >
            <Readable>
              <Translation
                capitalize
                i18nKey={i18nKey}
              />
            </Readable>
          </Typography>
        </Grid.Header>
      ) : null}
      {cards}
    </Grid.Section>
  );
};
