import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { Card, ControlCards, Switch, useGridItem } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useContext } from 'preact/hooks';

import { getId } from '../../api.js';
import { useActuator } from '../../hooks/use-actuator.js';
import { RouteContext } from '../../hooks/use-route.js';
import { TActuator } from '../../objects.js';
import { pushRoute } from '../../state/stacks.js';
import { getObjectName } from '../../state/title.js';
import { getLabel } from '../../state/translation.js';
import { useCardProps } from './props.js';

// more than that are easier to be found on a page, where they are by room
const MAX_MEMBERS = 8;

/** What a group switches, if it can be shown in a card above the page. */
export const useMembers = (
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  group: TActuator,
): TActuator[] => {
  const { route } = useContext(RouteContext);
  const { lights = [] } = ensureKeys(group, 'lights');
  const { outputs = lights } = ensureKeys(group, 'outputs');

  return route === getId(group) || outputs.length > MAX_MEMBERS
    ? []
    : (outputs as TActuator[]);
};

const MemberRow: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  actuator: TActuator;
  name: string;
}> = ({ actuator, name }) => {
  const { flip, isOn } = useActuator(actuator);

  return (
    <Card.Row
      value={
        <Switch.Root
          aria-label={name}
          checked={isOn}
          onCheckedChange={flip}
        >
          <Switch.Thumb />
        </Switch.Root>
      }
    >
      {name}
    </Card.Row>
  );
};

/** The card of a group: opened above the page, it has a switch for each member. */
export const GroupCard: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  group: TActuator;
  members: TActuator[];
}> = ({ children, group, members }) => {
  const item = useGridItem();
  const props = useCardProps(group);
  const { isOn, states } = useActuator(group);

  if (!item?.open) return <>{children}</>;

  return (
    <ControlCards.List
      {...props}
      status={states[isOn ? 0 : 1]}
    >
      <Card.Rows>
        <MemberRow
          actuator={group}
          name={getLabel('allMembers')}
        />
        {members.map((member) => (
          <MemberRow
            key={getId(member)}
            actuator={member}
            name={getObjectName(member, group)}
          />
        ))}
        <Card.Row
          onClick={() => {
            item.setOpen(false);
            pushRoute(getId(group));
          }}
        >
          {getLabel('details')}
        </Card.Row>
      </Card.Rows>
      <Card.CloseButton aria-label={getLabel('close')} />
    </ControlCards.List>
  );
};
