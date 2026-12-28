import { Card, forwardClick, Symbol } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { useActuator } from '../../hooks/use-actuator.js';
import { useCardProps } from './props.js';

export type SwitchProps = Pick<
  ReturnType<typeof useActuator>,
  'flip' | 'isPending' | 'isSet'
> & {
  label: string;
  tint?: string;
};

/** In the middle until the device has done what it was told. */
export const CardSwitch: FunctionComponent<SwitchProps> = ({
  flip,
  isPending,
  isSet,
  label,
  tint,
}) => (
  <Card.Switch
    aria-label={label}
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
    ReturnType<typeof useCardProps> & { tint?: string }
> = ({
  children,
  className,
  emphasizedIcon,
  icon,
  isOn,
  label,
  states,
  tint,
  ...switchProps
}) => (
  <Card.Root
    active={isOn}
    className={className}
    onClick={forwardClick('[role=switch]')}
  >
    <Card.Symbol tint={tint}>
      <Symbol
        box="square"
        emphasizedIcon={emphasizedIcon}
        icon={icon}
      />
    </Card.Symbol>
    <Card.Title>{label}</Card.Title>
    <Card.Value>{states[isOn ? 0 : 1]}</Card.Value>
    <CardSwitch
      {...switchProps}
      label={label}
      tint={tint}
    />
    {children}
  </Card.Root>
);
