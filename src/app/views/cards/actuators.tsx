import {
  Card,
  CardActions,
  cardSizes,
  ControlCards,
  Symbol,
} from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useId, useRef } from 'preact/hooks';

import { serialized } from '../../api.js';
import { getLightColor } from '../../colors.js';
import { useActuator } from '../../hooks/use-actuator.js';
import { useTypedCollector, useTypedEmitter } from '../../hooks/use-api.js';
import { useDraft } from '../../hooks/use-draft.js';
import { useOnChange } from '../../hooks/use-on-change.js';
import { useSettable } from '../../hooks/use-settable.js';
import {
  TBinaryActuator,
  TBrightnessActuator,
  TTrigger,
} from '../../objects.js';
import { locale$ } from '../../state/translation.js';
import { TimeLabel } from '../time-label.js';
import { DetailsButton } from './details-button.js';
import { CardItem } from './item.js';
import { getCardProps } from './props.js';
import { CardSwitch, SwitchedCard } from './switched.js';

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
}> = ({ actuator }) => (
  <CardItem
    object={actuator}
    supportedSizes={cardSizes.binaryControl}
  >
    <SwitchedCard
      {...useActuator(actuator)}
      {...getCardProps(actuator)}
      tint={getTint(actuator)}
    >
      <DetailsButton object={actuator} />
    </SwitchedCard>
  </CardItem>
);

export const BrightnessCard: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  actuator: TBrightnessActuator;
}> = ({ actuator }) => {
  const { isOn, states, ...switchProps } = useActuator(actuator);
  const { emphasizedIcon, icon, label } = getCardProps(actuator, 1);
  const tint = getTint(actuator);
  const labelId = useId();

  // what it's set to, not to jump back until the lamp is there
  const { setValue = 0 } = useSettable(serialized(actuator.brightness));
  const [brightness, setBrightness] = useDraft(
    setValue,
    useTypedCollector(serialized(actuator.brightness)),
  );

  const getText = (percentage: string) =>
    [states[isOn ? 0 : 1], percentage].join(' · ');

  return (
    <CardItem
      defaultSize="2x1"
      hasMenu={false}
      object={actuator}
      supportedSizes={cardSizes.numericalControl}
    >
      {/* `ControlCards.Slider`, but for the switch: see `SwitchedCard` */}
      <Card.Root active={false}>
        <Card.Symbol active={isOn && brightness > 0}>
          <Symbol
            box="square"
            emphasizedIcon={emphasizedIcon}
            icon={icon}
          />
        </Card.Symbol>
        <Card.Slider
          format={PERCENT}
          getAriaValueText={getText}
          label={label}
          labelId={labelId}
          locale={locale$.value}
          max={1}
          min={0}
          tint={tint}
          value={brightness}
          onPress={switchProps.flip}
          onValueChange={setBrightness}
        >
          {getText}
        </Card.Slider>
        <CardSwitch
          {...switchProps}
          labelId={labelId}
          tint={tint}
        />
        <DetailsButton object={actuator} />
      </Card.Root>
    </CardItem>
  );
};

export const TriggerCard: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  trigger: TTrigger;
}> = ({ trigger }) => {
  const setTrigger = useTypedCollector(serialized(trigger.main));

  const { value } = useTypedEmitter(serialized(trigger.lastSeen.main));

  // also lights up when triggered from elsewhere
  const actionsRef = useRef<CardActions>(null);
  useOnChange(value, () => actionsRef.current?.flash());

  return (
    <CardItem
      object={trigger}
      supportedSizes={cardSizes.binaryControl}
    >
      <ControlCards.Button
        {...getCardProps(trigger)}
        actionsRef={actionsRef}
        status={
          <TimeLabel
            options={NARROW}
            time={value}
          />
        }
        onClick={() => setTrigger(null)}
      >
        <DetailsButton object={trigger} />
      </ControlCards.Button>
    </CardItem>
  );
};
