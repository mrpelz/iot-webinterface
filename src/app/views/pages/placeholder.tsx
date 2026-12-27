import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { pkgName, pkgVersion } from '../../env.js';
import { swProxy } from '../../sw.js';

// shown until a page has been rebuilt with `@mrpelz/uikit-ish`
export const Placeholder: FunctionComponent = () => (
  <List.Root>
    <List.Section>
      <List.Group>
        <List.Item>
          <List.Content>
            <List.Title>
              {pkgName}@{pkgVersion}
            </List.Title>
          </List.Content>
        </List.Item>
        <List.Item>
          <List.Content>
            <List.Button
              onClick={() =>
                swProxy ? swProxy.removeRegistration() : location.reload()
              }
            >
              reload
            </List.Button>
          </List.Content>
        </List.Item>
      </List.Group>
    </List.Section>
  </List.Root>
);
