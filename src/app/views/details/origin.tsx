import { excludePattern } from '@iot/iot-monolith/tree';
import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useMemo } from 'preact/hooks';

import { getId, serialized } from '../../api.js';
import { useMatch, useTypedEmitter } from '../../hooks/use-api.js';
import { useDateFromEpoch, useTimeLabel } from '../../hooks/use-time-label.js';
import { api } from '../../main.js';
import { TButton } from '../../objects.js';
import { pushRoute } from '../../state/stacks.js';
import { getObjectName } from '../../state/title.js';
import { Key, ObjectName } from '../key.js';
import { Translation } from '../translation.js';
import { TDevice } from './connection.js';

/** The device which drives an output, and by which of its channels. */
export const DeviceItem: FunctionComponent<{ object: object }> = ({
  object,
}) => {
  const [device, channel] = useMemo(() => {
    const path = api.findDevicePath(getId(object));

    return [
      path && (api.getObject([...path.slice(0, -1), 'device']) as TDevice),
      path?.at(-1),
    ];
  }, [object]);

  if (!device) return null;

  return (
    <List.Item>
      <List.Content>
        <List.Title
          render={
            <button
              type="button"
              onClick={() => pushRoute(getId(device))}
            />
          }
        >
          <Translation
            capitalize
            i18nKey="device"
          />
        </List.Title>
      </List.Content>
      <List.Trailing>
        <List.Detail>
          <Key>{`${getObjectName(device)}.${channel}`}</Key>
        </List.Detail>
        <List.DrillIn />
      </List.Trailing>
    </List.Item>
  );
};

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
const ButtonItem: FunctionComponent<{ button: TButton }> = ({ button }) => {
  const { value } = useTypedEmitter(serialized(button.lastSeen.main));

  return (
    <List.Item>
      <List.Content>
        <List.Title>
          <ObjectName object={button} />
        </List.Title>
      </List.Content>
      <List.Trailing>
        <List.Detail>
          {useTimeLabel(useDateFromEpoch(value)) ?? '—'}
        </List.Detail>
      </List.Trailing>
    </List.Item>
  );
};

const manualMatch = { $: 'manualInputLogic' as const };
const automatedMatch = { $: 'automatedInputLogic' as const };

/** The buttons something is switched by. */
export const ButtonsSection: FunctionComponent<{ actuator: object }> = ({
  actuator,
}) => {
  const manual = useMatch(manualMatch, excludePattern);
  const automated = useMatch(automatedMatch, excludePattern);

  const id = getId(actuator);
  const buttons = [
    ...manual
      .filter(({ internal }) => getId(internal.output) === id)
      .flatMap(({ internal }) => internal.inputs),
    ...automated
      .filter(({ internal }) => getId(internal.output) === id)
      .flatMap(({ internal }) => internal.inputsManual),
  ];

  if (buttons.length === 0) return null;

  return (
    <List.Section>
      <List.Header prominence="nested">
        <List.Title>
          <Translation
            capitalize
            i18nKey="switchedBy"
          />
        </List.Title>
      </List.Header>
      <List.Group>
        {buttons.map((button) => (
          <ButtonItem
            key={getId(button)}
            button={button}
          />
        ))}
      </List.Group>
    </List.Section>
  );
};
