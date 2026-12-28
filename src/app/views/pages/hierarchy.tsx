import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useCallback } from 'preact/hooks';

import {
  arrayRenderer,
  objectRenderer,
  primitiveRenderer,
} from '../../components/json-viewer/basic-renderers.js';
import {
  collectInteractionReferenceRenderer,
  emitInteractionReferenceRenderer,
  getterRenderer,
  idRenderer,
  interactionTypeRenderer,
  levelRenderer,
  setterRenderer,
  speciesRenderer,
  triggerRenderer,
  valueTypeRenderer,
} from '../../components/json-viewer/hierarchy-renderers.js';
import { JSONViewer, Renderer } from '../../components/json-viewer/main.js';
import { useFirstTruthy } from '../../hooks/use-first-truthy.js';
import { useLocalStorage } from '../../hooks/use-local-storage.js';
import { root$ } from '../../state/navigation.js';

const DEFAULT_PATH = ['wurstHome', 'sonninstraße16', 'firstFloor'];

// the first one matching a value is used
const RENDERERS = new Set([
  collectInteractionReferenceRenderer,
  emitInteractionReferenceRenderer,
  getterRenderer,
  idRenderer,
  interactionTypeRenderer,
  levelRenderer,
  setterRenderer,
  speciesRenderer,
  triggerRenderer,
  valueTypeRenderer,
  arrayRenderer,
  objectRenderer,
  primitiveRenderer,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
] as Renderer<any>[]);

/**
 * Everything the backend sends, as it is. Opens at the path of a link, else
 * where it was left the last time.
 */
export const Hierarchy: FunctionComponent<{ path: string[] }> = ({ path }) => {
  const root = root$.value;
  const isLinked = path.length > 0;

  const [savedPath, setSavedPath] = useLocalStorage<PropertyKey[]>(
    'diagnostics-hierarchy-path',
  );
  const initialPath = useFirstTruthy(savedPath) ?? DEFAULT_PATH;

  const handlePathChange = useCallback(
    (paths: PropertyKey[][]) => {
      const last = paths.at(-1);
      if (!last || isLinked) return;

      setSavedPath(last.length > DEFAULT_PATH.length ? last : undefined);
    },
    [isLinked, setSavedPath],
  );

  if (!root) return null;

  return (
    <List.Root>
      <List.Section>
        <List.Block strong>
          <JSONViewer
            autoExpandPath={isLinked ? path : initialPath}
            handlePathChange={handlePathChange}
            markedPath={isLinked ? path : undefined}
            renderers={RENDERERS}
            rootLabel="Hierarchy"
            value={root}
          />
        </List.Block>
      </List.Section>
    </List.Root>
  );
};
