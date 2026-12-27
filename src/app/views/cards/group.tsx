import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { forwardClick, List, Stack, Switch, Symbol } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useContext, useId } from 'preact/hooks';

import { getId } from '../../api.js';
import { useActuator } from '../../hooks/use-actuator.js';
import { RouteContext } from '../../hooks/use-route.js';
import { getCardIcon } from '../../icons.js';
import { TActuator } from '../../objects.js';
import { pushRoute } from '../../state/stacks.js';
import { getObjectName } from '../../state/title.js';
import { getLabel } from '../../state/translation.js';

// more than that are easier to be found on a page, where they are by room
const MAX_MEMBERS = 8;

/** What a group switches, if that isn't too much for a `Layer`. */
export const useMembers = (object: object): TActuator[] => {
  const { route } = useContext(RouteContext);
  const group = object as TActuator;
  const { lights = [] } = ensureKeys(group, 'lights');
  const { outputs = lights } = ensureKeys(group, 'outputs');

  return route === getId(object) || outputs.length > MAX_MEMBERS
    ? []
    : (outputs as TActuator[]);
};

const ActuatorItem: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  actuator: TActuator;
  name: string;
}> = ({ actuator, name }) => {
  const id = useId();
  const { flip, isOn, states } = useActuator(actuator);
  const { emphasizedIcon, icon } = getCardIcon(actuator);

  return (
    <List.Item onClick={forwardClick('[role=switch]')}>
      <List.Leading>
        <List.Image variant="symbol">
          <Symbol icon={(isOn && emphasizedIcon) || icon} />
        </List.Image>
      </List.Leading>
      <List.Content>
        <List.Title id={id}>{name}</List.Title>
      </List.Content>
      <List.Trailing>
        <Stack
          align="center"
          axis="horizontal"
          spacing="small"
        >
          <List.Detail>{states[isOn ? 0 : 1]}</List.Detail>
          <Switch.Root
            aria-labelledby={id}
            checked={isOn}
            onCheckedChange={flip}
          >
            <Switch.Thumb />
          </Switch.Root>
        </Stack>
      </List.Trailing>
    </List.Item>
  );
};

/** A switch for a group and for each of its members, and the way to its page. */
export const GroupList: FunctionComponent<{
  group: object;
  members: TActuator[];
  onLeave: () => void;
}> = ({ group, members, onLeave }) => (
  <List.Root>
    <List.Section>
      <List.Group>
        <ActuatorItem
          actuator={group as TActuator}
          name={getLabel('allMembers')}
        />
      </List.Group>
    </List.Section>
    <List.Section>
      <List.Group>
        {members.map((member) => (
          <ActuatorItem
            key={getId(member)}
            actuator={member}
            name={getObjectName(member, group)}
          />
        ))}
      </List.Group>
    </List.Section>
    <List.Section>
      <List.Group>
        <List.Item>
          <List.Content>
            <List.Title
              render={
                <button
                  type="button"
                  onClick={() => {
                    onLeave();
                    pushRoute(getId(group));
                  }}
                />
              }
            >
              {getLabel('details')}
            </List.Title>
          </List.Content>
          <List.Trailing>
            <List.DrillIn />
          </List.Trailing>
        </List.Item>
      </List.Group>
    </List.Section>
  </List.Root>
);
