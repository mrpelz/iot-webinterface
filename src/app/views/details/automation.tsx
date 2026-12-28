import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { List, Segmented } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useMemo } from 'preact/hooks';

import { serialized } from '../../api.js';
import { useTypedCollector, useTypedEmitter } from '../../hooks/use-api.js';
import { useAutomation } from '../../hooks/use-automation.js';
import { TAutomatedInputLogic } from '../../objects.js';
import { getLogRoute, getRoomName } from '../../state/navigation.js';
import { pushRoute } from '../../state/stacks.js';
import { t } from '../../state/translation.js';
import { Cards, CardSection } from '../cards/main.js';
import { ButtonItem, DetailItem } from '../items.js';

const modes = ['on', 'paused', 'off'] as const;

const descriptions = {
  off: 'automationOffDescription',
  on: 'automationOnDescription',
  paused: 'automationPausedDescription',
} as const;

/** Whether the automation does something, and if not, until when. */
const Mode: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  automation: TAutomatedInputLogic;
}> = ({ automation }) => {
  const { automationEnable } = automation;
  const { manual, permanent } = automationEnable;
  // not every automation has a schedule
  const { scheduled } = useMemo(
    () => ensureKeys(automationEnable, 'scheduled'),
    [automationEnable],
  );

  const { value: isPermanent = false } = useTypedEmitter(serialized(permanent));
  const { value: isManual = false } = useTypedEmitter(serialized(manual));
  const { value: isScheduled } = useTypedEmitter(serialized(scheduled));

  const setPermanent = useTypedCollector(serialized(permanent));
  const setManual = useTypedCollector(serialized(manual));

  // what comes of all these
  const { running, state } = useAutomation(automation);

  const mode = (() => {
    if (!isPermanent) return 'off';

    return isManual ? 'on' : 'paused';
  })();

  return (
    <List.Section>
      <List.Group>
        <List.Item>
          <List.Span>
            <Segmented.Root
              aria-label={t(($) => $.state)}
              value={mode}
              onValueChange={(next) => {
                setPermanent(next !== 'off');
                if (next !== 'off') setManual(next === 'on');
              }}
            >
              {modes.map((name) => (
                <Segmented.Item
                  key={name}
                  value={name}
                >
                  {t(($) => $[name])}
                </Segmented.Item>
              ))}
              <Segmented.Highlight />
            </Segmented.Root>
          </List.Span>
        </List.Item>
        <DetailItem i18nKey="state">
          {[t(($) => $[state]), running?.label ?? []].flat().join(' · ')}
        </DetailItem>
        {scheduled ? (
          <DetailItem i18nKey="schedule">
            {t(($) => $[isScheduled ? 'active' : 'inactive'])}
          </DetailItem>
        ) : null}
      </List.Group>
      <List.Footer>{t(($) => $[descriptions[mode]])}</List.Footer>
    </List.Section>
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

  // the log tells by room what automations do
  const room = getRoomName(serialized(automation).$path);

  return (
    <>
      <List.Root>
        <Mode automation={automation} />
      </List.Root>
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
      {room ? (
        <List.Root>
          <List.Section>
            <List.Group>
              <ButtonItem
                onClick={() => pushRoute(getLogRoute('logicReasoning', room))}
              >
                {t(($) => $.showLog)}
              </ButtonItem>
            </List.Group>
          </List.Section>
        </List.Root>
      ) : null}
    </>
  );
};
