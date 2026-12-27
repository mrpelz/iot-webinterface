import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useMemo } from 'preact/hooks';

import { serialized } from '../../api.js';
import { useTypedCollector, useTypedEmitter } from '../../hooks/use-api.js';
import { TAutomatedInputLogic } from '../../objects.js';
import { Cards, CardSection } from '../cards/main.js';
import { DetailItem, SwitchItem } from '../items.js';
import { Translation } from '../translation.js';

/** All that has to be on for the automation to do something. */
const Conditions: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  automation: TAutomatedInputLogic;
}> = ({ automation: { automationEnable } }) => {
  const { manual, permanent } = automationEnable;
  const { scheduled } = useMemo(
    () => ensureKeys(automationEnable, 'scheduled'),
    [automationEnable],
  );

  const { value: isPermanent } = useTypedEmitter(serialized(permanent));
  const { value: isManual } = useTypedEmitter(serialized(manual));
  const { value: isScheduled } = useTypedEmitter(serialized(scheduled));

  return (
    <List.Group>
      <SwitchItem
        i18nKey="enabled"
        isOn={isPermanent}
        onChange={useTypedCollector(serialized(permanent))}
      />
      <SwitchItem
        i18nKey="notPaused"
        isOn={isManual}
        onChange={useTypedCollector(serialized(manual))}
      />
      {scheduled ? (
        <DetailItem i18nKey="schedule">
          <Translation i18nKey={isScheduled ? 'on' : 'off'} />
        </DetailItem>
      ) : null}
    </List.Group>
  );
};

export const Automation: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  automation: TAutomatedInputLogic;
}> = ({ automation }) => {
  const {
    internal: { inputsAutomated, output },
    timerAutomation,
    timerOutput,
  } = automation;

  return (
    <>
      <Cards>
        <CardSection objects={[automation]} />
        <CardSection
          i18nKey="controls"
          objects={[output]}
        />
        <CardSection
          i18nKey="triggeredBy"
          objects={inputsAutomated}
        />
        <CardSection
          i18nKey="timers"
          objects={[timerOutput, timerAutomation]}
        />
      </Cards>
      <List.Root>
        <List.Section>
          <Conditions automation={automation} />
        </List.Section>
      </List.Root>
    </>
  );
};
