import { excludePattern } from '@iot/iot-monolith/tree';
import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { getId, serialized } from '../../api.js';
import {
  useMatch,
  useTypedCollector,
  useTypedEmitter,
} from '../../hooks/use-api.js';
import {
  TActuator,
  TBrightnessActuator,
  TBuzzer,
  TRGBLight,
} from '../../objects.js';
import { Cards, CardSection } from '../cards/main.js';
import { ButtonItem, StepperItem, TimeItem } from '../items.js';
import { Translation } from '../translation.js';
import { ColorItem } from './color.js';
import { Members } from './members.js';
import { ButtonsSection, DeviceItem } from './origin.js';

const automatedMatch = { $: 'automatedInputLogic' as const };

/** How long an LED takes to reach a new brightness, empty for its default. */
const RampTimeItem: FunctionComponent<{
  rampTime: Extract<
    TBrightnessActuator,
    { customRampTime: object }
  >['customRampTime'];
}> = ({ rampTime }) => {
  const { value } = useTypedEmitter(serialized(rampTime));
  const setValue = useTypedCollector(serialized(rampTime));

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
        // the backend takes `null`, though its type doesn't tell
        <ButtonItem onClick={() => setValue(null as unknown as number)}>
          <Translation
            capitalize
            i18nKey="resetToDefault"
          />
        </ButtonItem>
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
            {isRGBLight(actuator) ? <ColorItem light={actuator} /> : null}
            <DeviceItem object={actuator} />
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
