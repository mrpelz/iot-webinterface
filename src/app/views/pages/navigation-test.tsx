import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useContext, useState } from 'preact/hooks';

import { RouteContext, useCloseOnLeave } from '../../hooks/use-route.js';
import { getDiagnosticsRoute } from '../../state/navigation.js';
import { popRoute, pushRoute, resetStack } from '../../state/stacks.js';

const ROUTES = [getDiagnosticsRoute('test'), 'livingRoom', 'settings'];

const CloseOnLeave: FunctionComponent = () => {
  useCloseOnLeave();

  return null;
};

export const Test: FunctionComponent = () => {
  const { index, root } = useContext(RouteContext);
  const [isClosedOnLeave, setClosedOnLeave] = useState(false);

  return (
    <List.Root>
      <List.Section>
        <List.Header prominence="nested">
          <List.Title>
            {root}, {index}
          </List.Title>
        </List.Header>
        <List.Group>
          {ROUTES.map((route) => (
            <List.Item key={route}>
              <List.Content>
                <List.Button onClick={() => pushRoute(route)}>
                  open {route}
                </List.Button>
              </List.Content>
            </List.Item>
          ))}
        </List.Group>
      </List.Section>
      <List.Section>
        <List.Group>
          <List.Item>
            <List.Content>
              <List.Button
                disabled={index === 0}
                onClick={popRoute}
              >
                back
              </List.Button>
            </List.Content>
          </List.Item>
          <List.Item>
            <List.Content>
              <List.Button
                disabled={index === 0}
                onClick={resetStack}
              >
                back to root
              </List.Button>
            </List.Content>
          </List.Item>
          <List.Item>
            <List.Content>
              <List.Button
                disabled={index === 0 || isClosedOnLeave}
                onClick={() => setClosedOnLeave(true)}
              >
                close when leaving this stack
              </List.Button>
              {isClosedOnLeave ? <CloseOnLeave /> : null}
            </List.Content>
          </List.Item>
        </List.Group>
      </List.Section>
    </List.Root>
  );
};
