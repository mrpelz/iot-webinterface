import { excludePattern } from '@iot/iot-monolith/tree';
import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { getId, serialized } from '../../api.js';
import { useActuator } from '../../hooks/use-actuator.js';
import {
  useMatch,
  useTypedCollectorNullable,
  useTypedEmitter,
} from '../../hooks/use-api.js';
import {
  TActuator,
  TBrightnessActuator,
  TBuzzer,
  TRGBLight,
} from '../../objects.js';
import { t } from '../../state/translation.js';
import { getPercentage } from '../../util/string.js';
import { Cards, CardSection } from '../cards/main.js';
import { ButtonItem, DetailItem, StepperItem, TimeItem } from '../items.js';
import { ColorItem } from './color.js';
import { Members } from './members.js';
import { ButtonsSection } from './origin.js';

const automatedMatch = { $: 'automatedInputLogic' as const };

/** How long an LED takes to reach a new brightness, empty for its default. */
const RampTimeItem: FunctionComponent<{
  rampTime: Extract<
    TBrightnessActuator,
    { customRampTime: object }
  >['customRampTime'];
}> = ({ rampTime }) => {
  const { value } = useTypedEmitter(serialized(rampTime));
  const setValue = useTypedCollectorNullable(serialized(rampTime));

  return (
    <>
      <StepperItem
        i18nKey="rampTime"
        step={100}
        unit="ms"
        value={value}
        onChange={setValue}
      />
      {typeof value === 'number' ? (
        <ButtonItem onClick={() => setValue(null)}>
          {t(($) => $.resetToDefault)}
        </ButtonItem>
      ) : null}
    </>
  );
};

/** Its state in words, as on its card, and how bright it is. */
const StateItems: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  actuator: TActuator;
}> = ({ actuator }) => {
  const { isOn, states } = useActuator(actuator);
  const { brightness } = ensureKeys(actuator, 'brightness');
  const { value } = useTypedEmitter(serialized(brightness));

  return (
    <>
      <DetailItem i18nKey="state">{states[isOn ? 0 : 1]}</DetailItem>
      {typeof value === 'number' ? (
        <DetailItem i18nKey="brightness">{getPercentage(value)}</DetailItem>
      ) : null}
    </>
  );
};

const isRGBLight = (actuator: object): actuator is TRGBLight =>
  '$' in actuator && actuator.$ === 'ledRGB';

export const Actuator: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  actuator: TActuator | TBuzzer | TRGBLight;
}> = ({ actuator }) => {
  // not all outputs have a timer or tell times, only groups have members
  const { offTimer } = ensureKeys(actuator, 'offTimer');
  const { actuatorStaleness } = ensureKeys(actuator, 'actuatorStaleness');
  const {
    lastChange = actuatorStaleness?.lastChange,
    lastSeen = actuatorStaleness?.lastSeen,
  } = ensureKeys(actuator, 'lastChange', 'lastSeen');
  const { customRampTime } = ensureKeys(actuator, 'customRampTime');
  const { lights } = ensureKeys(actuator, 'lights');
  const { outputs = lights } = ensureKeys(actuator, 'outputs');

  const automations = useMatch(automatedMatch, excludePattern).filter(
    ({ internal }) => getId(internal.output) === getId(actuator),
  );

  return (
    <>
      <Cards>
        <CardSection objects={offTimer ? [actuator, offTimer] : [actuator]} />
        <CardSection
          i18nKey="automations"
          objects={automations}
        />
        {outputs ? <Members objects={outputs} /> : null}
      </Cards>
      <List.Root>
        <List.Section>
          <List.Group>
            {'flip' in actuator ? <StateItems actuator={actuator} /> : null}
            {isRGBLight(actuator) ? <ColorItem light={actuator} /> : null}
            {lastChange && lastSeen ? (
              <>
                <TimeItem
                  i18nKey="lastChange"
                  time={serialized(lastChange.main)}
                />
                <TimeItem
                  i18nKey="lastSeen"
                  time={serialized(lastSeen.main)}
                />
              </>
            ) : null}
            {customRampTime ? <RampTimeItem rampTime={customRampTime} /> : null}
          </List.Group>
        </List.Section>
        <ButtonsSection actuator={actuator} />
      </List.Root>
    </>
  );
};
