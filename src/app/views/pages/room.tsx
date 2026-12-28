import { FunctionComponent } from 'preact';
import { useMemo } from 'preact/hooks';

import { globalProperties } from '../../state/global-properties.js';
import { rooms$ } from '../../state/navigation.js';
import { roomProperties } from '../../state/room-properties.js';
import { flags$ } from '../../util/flags.js';
import { Cards, CardSection } from '../cards/main.js';
import { HallwayStream } from '../hallway-stream.js';

const Sections: FunctionComponent<{
  properties$: ReturnType<typeof globalProperties | typeof roomProperties>;
}> = ({ properties$ }) => {
  const properties = properties$.value;
  const { lights, rest, scenes, security, sensors, timers } = properties;

  return (
    <Cards>
      {'people' in properties ? (
        <CardSection
          i18nKey="people"
          objects={properties.people}
        />
      ) : null}
      {'appliances' in properties ? (
        <CardSection
          i18nKey="appliances"
          objects={properties.appliances}
        />
      ) : null}
      <CardSection
        i18nKey="security"
        objects={security}
      />
      <CardSection
        i18nKey="sensors"
        objects={sensors}
      />
      <CardSection
        i18nKey="lights"
        objects={lights}
      />
      <CardSection
        i18nKey="scenes"
        objects={scenes}
      />
      <CardSection
        i18nKey="timers"
        objects={timers}
      />
      <CardSection
        i18nKey="miscellaneous"
        objects={rest}
      />
    </Cards>
  );
};

export const Global: FunctionComponent = () => (
  <>
    {flags$.hallwayStreamEnable.value ? <HallwayStream /> : null}
    <Sections properties$={useMemo(globalProperties, [])} />
  </>
);

export const Room: FunctionComponent<{ name: string }> = ({ name }) => {
  const room = rooms$.value?.find(({ $ }) => $ === name);

  const properties$ = useMemo(
    () => (room ? roomProperties(room) : undefined),
    [room],
  );

  return properties$ ? <Sections properties$={properties$} /> : null;
};
