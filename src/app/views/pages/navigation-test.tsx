import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { goRoot, goUp, isRoot$, setSubPath } from '../../state/path.js';

export const Test: FunctionComponent = () => {
  const isRoot = isRoot$.value;

  return (
    <List.Root>
      <List.Section>
        <List.Group>
          <List.Item>
            <List.Content>
              <List.Button
                onClick={() =>
                  setSubPath(Math.round(Math.random() * 10 ** 16).toString(16))
                }
              >
                go down
              </List.Button>
            </List.Content>
          </List.Item>
          <List.Item>
            <List.Content>
              <List.Button
                disabled={isRoot}
                onClick={goUp}
              >
                go up
              </List.Button>
            </List.Content>
          </List.Item>
          <List.Item>
            <List.Content>
              <List.Button
                disabled={isRoot}
                onClick={goRoot}
              >
                go root
              </List.Button>
            </List.Content>
          </List.Item>
        </List.Group>
      </List.Section>
    </List.Root>
  );
};
