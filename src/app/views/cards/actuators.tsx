import { cardSizes, ControlCards, Grid } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { getLightColor } from '../../colors.js';
import { useActuator } from '../../hooks/use-actuator.js';
import { useTypedCollector, useTypedEmitter } from '../../hooks/use-api.js';
import { useDraft } from '../../hooks/use-draft.js';
import { useDateFromEpoch, useTimeLabel } from '../../hooks/use-time-label.js';
import { getCardIcon } from '../../icons.js';
import {
  TBinaryActuator,
  TBrightnessActuator,
  TTrigger,
} from '../../objects.js';
import { getObjectName } from '../../state/title.js';
import { i18n$ } from '../../state/translation.js';
import { PageButton } from './page-button.js';

const NARROW = { style: 'narrow' } as const;
const PERCENT = { style: 'percent' } as const;

const getTint = (actuator: TBinaryActuator | TBrightnessActuator) =>
  actuator.topic === 'lighting'
    ? getLightColor(String(serialized(actuator).$path?.at(-1)))
    : undefined;

export const SwitchCard: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  actuator: TBinaryActuator;
}> = ({ actuator }) => {
  const { flip, isOn, states } = useActuator(actuator);

  return (
    <Grid.Item supportedSizes={cardSizes.binaryControl}>
      <ControlCards.Switch
        {...getCardIcon(serialized(actuator))}
        checked={isOn}
        label={getObjectName(actuator)}
        states={states}
        tint={getTint(actuator)}
        onCheckedChange={flip}
      >
        <PageButton object={actuator} />
      </ControlCards.Switch>
    </Grid.Item>
  );
};

export const BrightnessCard: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  actuator: TBrightnessActuator;
}> = ({ actuator }) => {
  const { translationLanguage, translationLocale } = i18n$.value;
  const { flip, isOn, states } = useActuator(actuator);

  const { value } = useTypedEmitter(serialized(actuator.brightness));
  const [brightness, setBrightness] = useDraft(
    // `null` until the lamp has reported it
    typeof value === 'number' ? value : 0,
    useTypedCollector(serialized(actuator.brightness)),
  );

  return (
    <Grid.Item
      defaultSize="2x1"
      supportedSizes={cardSizes.numericalControl}
    >
      <ControlCards.Slider
        {...getCardIcon(serialized(actuator))}
        brightness
        checked={isOn}
        format={PERCENT}
        label={getObjectName(actuator)}
        locale={translationLocale ?? translationLanguage}
        max={1}
        states={states}
        tint={getTint(actuator)}
        value={brightness}
        onCheckedChange={flip}
        onValueChange={setBrightness}
      >
        <PageButton object={actuator} />
      </ControlCards.Slider>
    </Grid.Item>
  );
};

export const TriggerCard: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  trigger: TTrigger;
}> = ({ trigger }) => {
  const setTrigger = useTypedCollector(serialized(trigger.main));

  const { value } = useTypedEmitter(serialized(trigger.lastSeen.main));
  const lastSeen = useTimeLabel(useDateFromEpoch(value), undefined, NARROW);

  return (
    <Grid.Item supportedSizes={cardSizes.binaryControl}>
      <ControlCards.Button
        {...getCardIcon(serialized(trigger))}
        label={getObjectName(trigger)}
        status={lastSeen ?? '—'}
        onClick={() => setTrigger(null)}
      />
    </Grid.Item>
  );
};
