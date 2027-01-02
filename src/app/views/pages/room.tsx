import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import {
  getDevicesRoute,
  getHierarchyRoute,
  rooms$,
} from '../../state/navigation.js';
import {
  getGlobalSections,
  getRoomSections,
  SectionObjects,
} from '../../state/sections.js';
import { Cards, CardSection } from '../cards/main.js';
import { GlobalStreams } from '../global-streams.js';
import { LinkItem } from '../items.js';

const Sections: FunctionComponent<{ sections: SectionObjects }> = ({
  sections,
}) => (
  <Cards>
    {sections.map(([section, objects]) => (
      <CardSection
        key={section}
        i18nKey={section}
        objects={objects}
      />
    ))}
  </Cards>
);

export const Global: FunctionComponent = () => (
  <>
    <GlobalStreams />
    <Sections sections={getGlobalSections()} />
  </>
);

export const Room: FunctionComponent<{ name: string }> = ({ name }) => {
  const room = rooms$.value?.find(({ $ }) => $ === name);

  const sections = getRoomSections(name);

  if (!room || !sections) return null;

  return (
    <>
      <Sections sections={sections} />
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
