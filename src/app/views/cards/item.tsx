import { Grid, GridSize } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useContext } from 'preact/hooks';

import { getId } from '../../api.js';
import { CardLayoutContext } from '../../hooks/use-card-layout.js';
import { useObjectName } from '../../hooks/use-object-name.js';
import { getLabel } from '../../state/translation.js';
import { getFittingSize } from './size.js';

/** The place of a card in its grid, which can be moved, resized and hidden. */
export const CardItem: FunctionComponent<{
  defaultSize?: GridSize;
  object: object;
  supportedSizes: readonly GridSize[];
  titleLines?: number;
}> = ({
  children,
  defaultSize: smallestSize = '1x1',
  object,
  supportedSizes,
  titleLines = 2,
}) => {
  const layout = useContext(CardLayoutContext);
  const id = getId(object);

  const defaultSize = getFittingSize(
    useObjectName(object),
    smallestSize,
    supportedSizes,
    titleLines,
  );

  return (
    <Grid.Item
      dropName={id}
      reorderHandle={layout?.handle}
      size={layout?.sizes[id] ?? defaultSize}
      supportedSizes={supportedSizes}
      onSizeChange={(size) =>
        layout?.resize(id, size === defaultSize ? undefined : size)
      }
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
