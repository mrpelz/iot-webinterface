import { Grid, GridOpenSize, GridSize } from '@mrpelz/uikit-ish';
import { ComponentChildren, FunctionComponent } from 'preact';
import { useContext, useState } from 'preact/hooks';

import { getId } from '../../api.js';
import { CardLayoutContext } from '../../hooks/use-card-layout.js';
import { useObjectName } from '../../hooks/use-object-name.js';
import { getLabel } from '../../state/translation.js';
import { CardMenu } from './menu.js';
import { getFittingSize } from './size.js';

/** The place of a card in its grid, which can be moved, resized and hidden. */
export const CardItem: FunctionComponent<{
  defaultSize?: GridSize;
  hasMenu?: boolean;
  menuItems?: ComponentChildren;
  object: object;
  openSize?: GridOpenSize;
  supportedSizes: readonly GridSize[];
  titleLines?: number;
}> = ({
  children,
  defaultSize: smallestSize = '1x1',
  hasMenu = true,
  menuItems,
  object,
  openSize,
  supportedSizes,
  titleLines = 2,
}) => {
  const layout = useContext(CardLayoutContext);
  const id = getId(object);

  // opened above the page, a card is as high as it has to be: only if it's all
  // there is in the item
  const [isOpen, setOpen] = useState(false);

  const name = useObjectName(object);
  const defaultSize = getFittingSize(
    name,
    smallestSize,
    supportedSizes,
    titleLines,
  );

  return (
    <Grid.Item
      dropName={id}
      open={isOpen}
      openLabel={name}
      openSize={openSize}
      reorderHandle={layout?.handle}
      size={layout?.sizes[id] ?? defaultSize}
      supportedSizes={supportedSizes}
      onOpenChange={setOpen}
      onSizeChange={(size) =>
        layout?.resize(id, size === defaultSize ? undefined : size)
      }
    >
      {hasMenu && !isOpen ? (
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
        aria-label={getLabel('hide')}
        onClick={() => layout?.hide(id)}
      />
      <Grid.ResizeHandle aria-label={getLabel('resize')} />
    </Grid.Item>
  );
};
