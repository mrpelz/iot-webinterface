import { Card, forwardClick, Symbol } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useId } from 'preact/hooks';

import { useActuator } from '../../hooks/use-actuator.js';
import { getCardProps } from './props.js';

export type SwitchProps = Pick<
  ReturnType<typeof useActuator>,
  'flip' | 'isPending' | 'isSet'
> & {
  /** The id of what it's named by. */
  labelId: string;
  tint?: string;
};

/** In the middle until the device has done what it was told. */
export const CardSwitch: FunctionComponent<SwitchProps> = ({
  flip,
  isPending,
  isSet,
  labelId,
  tint,
}) => (
  <Card.Switch
    aria-labelledby={labelId}
    checked={isSet}
    indeterminate={isPending}
    tint={tint}
    onCheckedChange={flip}
  />
);

/**
 * A card with a switch, a press anywhere on it is one on the switch. Made of the
 * same parts as `ControlCards.Switch`, whose switch can only be on or off.
 */
export const SwitchedCard: FunctionComponent<
  ReturnType<typeof useActuator> &
    ReturnType<typeof getCardProps> & { tint?: string }
> = ({
  children,
  emphasizedIcon,
  icon,
  isOn,
  label,
  states,
  tint,
  ...switchProps
}) => {
  const labelId = useId();

  return (
    <Card.Root
      active={isOn}
      onClick={forwardClick('[role=switch]')}
    >
      <Card.Symbol tint={tint}>
        <Symbol
          box="square"
          emphasizedIcon={emphasizedIcon}
          icon={icon}
        />
      </Card.Symbol>
      <Card.Title id={labelId}>{label}</Card.Title>
      <Card.Value>{states[isOn ? 0 : 1]}</Card.Value>
      <CardSwitch
        {...switchProps}
        labelId={labelId}
        tint={tint}
      />
      {children}
    </Card.Root>
  );
};
