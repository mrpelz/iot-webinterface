import { styled } from 'goober';
import { FunctionComponent } from 'preact';

import { JSONViewer } from '../../../components/json-viewer/main.js';

const Margin = styled('section')`
  margin: 2rem;
`;

export const Test: FunctionComponent = () => (
  <Margin>
    <JSONViewer
      autoExpandPath={['a', 'b', 'c', 'd', 'e', 2]}
      rootLabel="Test"
      value={{
        a: {
          b: {
            c: {
              d: {
                e: [
                  { f: 'fuck I' },
                  { f: 'fuck II' },
                  { f: 'fuck III' },
                  { f: 'fuck IV' },
                ],
              },
            },
          },
        },
      }}
    />
  </Margin>
);
