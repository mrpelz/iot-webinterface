import { Grid, GridSize } from '@mrpelz/uikit-ish';
import { ComponentChildren, FunctionComponent } from 'preact';
import { useContext } from 'preact/hooks';

import { getId } from '../../api.js';
import { CardLayoutContext } from '../../hooks/use-card-layout.js';
import { useObjectName } from '../../hooks/use-object-name.js';
import { t } from '../../state/translation.js';
import { CardMenu } from './menu.js';
import { getFittingSize } from './size.js';

/** The place of a card in its grid, which can be moved, resized and hidden. */
export const CardItem: FunctionComponent<{
  defaultSize?: GridSize;
  hasMenu?: boolean;
  menuItems?: ComponentChildren;
  object: object;
  supportedSizes: readonly GridSize[];
  titleLines?: number;
}> = ({
  children,
  defaultSize: smallestSize = '1x1',
  hasMenu = true,
  menuItems,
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
      onSizeChange={(size, { merged }) =>
        layout?.resize(id, size === defaultSize ? undefined : size, merged)
      }
    >
      {hasMenu ? (
        <CardMenu
          items={menuItems}
          object={object}
        >
          {children}
        </CardMenu>
      ) : (
        children
      )}
      <Grid.RemoveButton
        aria-label={t(($) => $.hide)}
        onClick={() => layout?.hide(id)}
      />
      <Grid.ResizeHandle aria-label={t(($) => $.resize)} />
    </Grid.Item>
  );
};
