import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useMemo } from 'preact/hooks';

import { serialized } from '../../api.js';
import { globalProperties } from '../../state/global-properties.js';
import {
  getDevicesRoute,
  getHierarchyRoute,
  rooms$,
} from '../../state/navigation.js';
import { roomProperties } from '../../state/room-properties.js';
import { flags$ } from '../../util/flags.js';
import { CameraCarousel } from '../camera-streams.js';
import { Cards, CardSection } from '../cards/main.js';
import { LinkItem } from '../items.js';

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
    {flags$.hallwayStreamEnable.value ? <CameraCarousel /> : null}
    <Sections properties$={useMemo(globalProperties, [])} />
  </>
);

export const Room: FunctionComponent<{ name: string }> = ({ name }) => {
  const room = rooms$.value?.find(({ $ }) => $ === name);

  const properties$ = useMemo(
    () => (room ? roomProperties(room) : undefined),
    [room],
  );

  if (!room || !properties$) return null;

  return (
    <>
      <Sections properties$={properties$} />
      <List.Root>
        <List.Section>
          <List.Group>
            <LinkItem
              i18nKey="devices"
              route={getDevicesRoute(name)}
            />
            <LinkItem
              i18nKey="showInHierarchy"
              route={getHierarchyRoute(serialized(room).$path)}
            />
          </List.Group>
        </List.Section>
      </List.Root>
    </>
  );
};
