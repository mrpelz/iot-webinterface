import { excludePattern } from '@iot/iot-monolith/tree';
import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useMemo } from 'preact/hooks';

import { getId, serialized } from '../../api.js';
import { useMatch, useTypedEmitter } from '../../hooks/use-api.js';
import { api } from '../../main.js';
import { TButton } from '../../objects.js';
import { getHierarchyRoute } from '../../state/navigation.js';
import { getObjectName } from '../../state/title.js';
import { t } from '../../state/translation.js';
import { LinkItem } from '../items.js';
import { Key, ObjectName } from '../key.js';
import { TimeLabel } from '../time-label.js';
import { TDevice } from './connection.js';

/** The device something is a part of, and by which of its channels. */
const DeviceItem: FunctionComponent<{ object: object }> = ({ object }) => {
  const [device, channel] = useMemo(() => {
    const id = getId(object);

    return [
      api.findDevice(id) as TDevice | undefined,
      api.findDevicePath(id)?.at(-1),
    ];
  }, [object]);

  if (!device || device === object) return null;

  return (
    <LinkItem
      detail={<Key>{`${getObjectName(device)}.${channel}`}</Key>}
      i18nKey="device"
      route={getId(device)}
    />
  );
};

/** Where to go on from an object: to its device, and its place in all of it. */
export const OriginSection: FunctionComponent<{ object: object }> = ({
  object,
}) => {
  const path = useMemo(() => api.findPath(getId(object)), [object]);

  return (
    <List.Section>
      <List.Group>
        <DeviceItem object={object} />
        <LinkItem
          i18nKey="showInHierarchy"
          route={getHierarchyRoute(path)}
        />
      </List.Group>
    </List.Section>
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
          <TimeLabel time={value} />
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
        <List.Title>{t(($) => $.switchedBy)}</List.Title>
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
