import { Grid, GridSize } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useContext } from 'preact/hooks';

import { getId } from '../../api.js';
import { CardLayoutContext } from '../../hooks/use-card-layout.js';
import { getLabel } from '../../state/translation.js';

/** The place of a card in its grid, which can be moved, resized and hidden. */
export const CardItem: FunctionComponent<{
  defaultSize?: GridSize;
  object: object;
  supportedSizes: readonly GridSize[];
}> = ({ children, defaultSize = '1x1', object, supportedSizes }) => {
  const layout = useContext(CardLayoutContext);
  const id = getId(object);

  return (
    <Grid.Item
      dropName={id}
      reorderHandle={layout?.handle}
      size={layout?.sizes[id] ?? defaultSize}
      supportedSizes={supportedSizes}
      onSizeChange={(size) => layout?.resize(id, size)}
    >
      {children}
      <Grid.RemoveButton
        aria-label={getLabel('hide')}
        onClick={() => layout?.hide(id)}
      />
      <Grid.ResizeHandle aria-label={getLabel('resize')} />
    </Grid.Item>
  );
};
