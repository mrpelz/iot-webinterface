import { CardActions, cardSizes, ControlCards } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useRef } from 'preact/hooks';

import { serialized } from '../../api.js';
import { getLightColor } from '../../colors.js';
import { useActuator } from '../../hooks/use-actuator.js';
import { useTypedCollector, useTypedEmitter } from '../../hooks/use-api.js';
import { useDraft } from '../../hooks/use-draft.js';
import { useOnChange } from '../../hooks/use-on-change.js';
import { useDateFromEpoch, useTimeLabel } from '../../hooks/use-time-label.js';
import {
  TBinaryActuator,
  TBrightnessActuator,
  TTrigger,
} from '../../objects.js';
import { i18n$ } from '../../state/translation.js';
import { DetailsButton } from './details-button.js';
import { GroupCard, useMembers } from './group.js';
import { CardItem } from './item.js';
import { useCardProps } from './props.js';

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
  const members = useMembers(actuator);

  return (
    <CardItem
      object={actuator}
      openSize={members.length > 0 ? '3x+' : undefined}
      supportedSizes={cardSizes.binaryControl}
    >
      <GroupCard
        group={actuator}
        members={members}
      >
        <ControlCards.Switch
          {...useCardProps(actuator)}
          checked={isOn}
          states={states}
          tint={getTint(actuator)}
          onCheckedChange={flip}
        >
          <DetailsButton object={actuator} />
        </ControlCards.Switch>
      </GroupCard>
    </CardItem>
  );
};

export const BrightnessCard: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  actuator: TBrightnessActuator;
}> = ({ actuator }) => {
  const { translationLanguage, translationLocale } = i18n$.value;
  const { flip, isOn, states } = useActuator(actuator);
  const members = useMembers(actuator);

  const { value } = useTypedEmitter(serialized(actuator.brightness));
  const [brightness, setBrightness] = useDraft(
    // `null` until the lamp has reported it
    typeof value === 'number' ? value : 0,
    useTypedCollector(serialized(actuator.brightness)),
  );

  return (
    <CardItem
      defaultSize="2x1"
      hasMenu={false}
      object={actuator}
      openSize={members.length > 0 ? '3x+' : undefined}
      supportedSizes={cardSizes.numericalControl}
    >
      <GroupCard
        group={actuator}
        members={members}
      >
        <ControlCards.Slider
          {...useCardProps(actuator)}
          brightness
          checked={isOn}
          format={PERCENT}
          locale={translationLocale ?? translationLanguage}
          max={1}
          states={states}
          tint={getTint(actuator)}
          value={brightness}
          onCheckedChange={flip}
          onValueChange={setBrightness}
        >
          <DetailsButton object={actuator} />
        </ControlCards.Slider>
      </GroupCard>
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
  const lastSeen = useTimeLabel(useDateFromEpoch(value), undefined, NARROW);

  // also lights up when triggered from elsewhere
  const actionsRef = useRef<CardActions>(null);
  useOnChange(value, () => actionsRef.current?.flash());

  return (
    <CardItem
      object={trigger}
      supportedSizes={cardSizes.binaryControl}
    >
      <ControlCards.Button
        {...useCardProps(trigger)}
        actionsRef={actionsRef}
        status={lastSeen ?? '—'}
        onClick={() => setTrigger(null)}
      />
    </CardItem>
  );
};
