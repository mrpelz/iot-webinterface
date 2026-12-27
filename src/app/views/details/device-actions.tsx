import { sfArrowClockwise } from '@bradleyhodges/sfsymbols/sfArrowClockwise';
import { sfLightbulbMax } from '@bradleyhodges/sfsymbols/sfLightbulbMax';
import { excludePattern } from '@iot/iot-monolith/tree';
import {
  ActionSheet,
  List,
  Symbol,
  useCreateActionSheetHandle,
} from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { useMatch, useTypedCollector } from '../../hooks/use-api.js';
import { getObjectName } from '../../state/title.js';
import { getLabel } from '../../state/translation.js';
import { ButtonItem } from '../items.js';
import { Translation } from '../translation.js';
import { TDevice } from './connection.js';

const identifyMatch = { $: 'identifyDevice' as const };
const resetMatch = { $: 'resetDevice' as const };

/** What can be done with a device itself, not all of them can do it. */
const useDeviceActions = (
  device: TDevice,
): { identify?: () => void; restart?: () => void } => {
  const [identifyDevice] = useMatch(identifyMatch, excludePattern, device);
  const [resetDevice] = useMatch(resetMatch, excludePattern, device);

  const identify = useTypedCollector(serialized(identifyDevice?.main));
  const reset = useTypedCollector(serialized(resetDevice?.main));

  return {
    identify: identifyDevice ? () => identify(null) : undefined,
    restart: resetDevice ? () => reset(null) : undefined,
  };
};

/** Asks before a device is restarted, at what it was opened by. */
const RestartSheet: FunctionComponent<{
  device: TDevice;
  handle: ReturnType<typeof useCreateActionSheetHandle>;
  onRestart: () => void;
}> = ({ device, handle, onRestart }) => (
  <ActionSheet.Root handle={handle}>
    <ActionSheet.Popup>
      <ActionSheet.Header>
        <ActionSheet.Title>{getObjectName(device)}</ActionSheet.Title>
        <ActionSheet.Description>
          <Translation i18nKey="restartDeviceDescription" />
        </ActionSheet.Description>
      </ActionSheet.Header>
      <ActionSheet.Actions>
        <ActionSheet.Action
          variant="destructive"
          onClick={onRestart}
        >
          {getLabel('restart')}
        </ActionSheet.Action>
      </ActionSheet.Actions>
    </ActionSheet.Popup>
  </ActionSheet.Root>
);

/** On the page of a device. */
export const DeviceActionSection: FunctionComponent<{ device: TDevice }> = ({
  device,
}) => {
  const { identify, restart } = useDeviceActions(device);
  const handle = useCreateActionSheetHandle();

  if (!identify && !restart) return null;

  return (
    <List.Section>
      <List.Group>
        {identify ? (
          <ButtonItem onClick={identify}>
            {getLabel('identifyDevice')}
          </ButtonItem>
        ) : null}
        {restart ? (
          <List.Item>
            <List.Content>
              <ActionSheet.Trigger
                handle={handle}
                render={<List.Button destructive />}
              >
                {getLabel('restartDevice')}
              </ActionSheet.Trigger>
              <RestartSheet
                device={device}
                handle={handle}
                onRestart={restart}
              />
            </List.Content>
          </List.Item>
        ) : null}
      </List.Group>
    </List.Section>
  );
};

/** In a list of devices, by swiping a row. */
export const DeviceSwipeActions: FunctionComponent<{ device: TDevice }> = ({
  device,
}) => {
  const { identify, restart } = useDeviceActions(device);
  const handle = useCreateActionSheetHandle();

  if (!identify && !restart) return null;

  return (
    <>
      <List.SwipeActions>
        {identify ? (
          <List.SwipeAction
            label={getLabel('identifyDevice')}
            tint="var(--color-ui-system-blue)"
            onClick={identify}
          >
            <Symbol icon={sfLightbulbMax} />
          </List.SwipeAction>
        ) : null}
        {restart ? (
          <ActionSheet.Trigger
            handle={handle}
            render={
              <List.SwipeAction
                label={getLabel('restartDevice')}
                tint="var(--color-ui-system-red)"
              />
            }
          >
            <Symbol icon={sfArrowClockwise} />
          </ActionSheet.Trigger>
        ) : null}
      </List.SwipeActions>
      {restart ? (
        <RestartSheet
          device={device}
          handle={handle}
          onRestart={restart}
        />
      ) : null}
    </>
  );
};
