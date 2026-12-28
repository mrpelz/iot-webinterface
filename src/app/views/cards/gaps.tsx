import { sfArrowTurnDownLeft } from '@bradleyhodges/sfsymbols/sfArrowTurnDownLeft';
import { sfPlus } from '@bradleyhodges/sfsymbols/sfPlus';
import { sfSquareDashed } from '@bradleyhodges/sfsymbols/sfSquareDashed';
import {
  Button,
  Grid,
  GridSize,
  Menu,
  Symbol,
  SymbolIcon,
  useSizeClass,
} from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useContext } from 'preact/hooks';

import { getId } from '../../api.js';
import { CardLayoutContext, getGapKind } from '../../hooks/use-card-layout.js';
import { PageObjectContext } from '../../hooks/use-object-name.js';
import { getCardIcon } from '../../icons.js';
import { getObjectName } from '../../state/title.js';
import { t } from '../../state/translation.js';

const DEFAULT_SIZE: GridSize = '1x1';

/** Keeps a place among the cards empty, it's only seen while they are edited. */
export const Gap: FunctionComponent<{ id: string }> = ({ id }) => {
  const layout = useContext(CardLayoutContext);
  if (!layout) return null;

  const { handle, removeGap, resize, sizes } = layout;
  const size = sizes[id] ?? DEFAULT_SIZE;

  const controls = (
    <>
      <Grid.RemoveButton
        aria-label={t(($) => $.remove)}
        onClick={() => removeGap(id)}
      />
      <Grid.ResizeHandle aria-label={t(($) => $.resize)} />
    </>
  );

  if (getGapKind(id) === 'spacer') {
    return (
      <Grid.Spacer
        dropName={id}
        reorderHandle={handle}
        size={size}
        onSizeChange={(next, { merged }) => resize(id, next, merged)}
      >
        {controls}
      </Grid.Spacer>
    );
  }

  return (
    <Grid.Break
      dropName={id}
      reorderHandle={handle}
      rows={Number(size.split('x')[1])}
      onRowsChange={(rows, { merged }) => resize(id, `1x${rows}`, merged)}
    >
      {controls}
    </Grid.Break>
  );
};

const Item: FunctionComponent<{ icon: SymbolIcon; onClick: () => void }> = ({
  children,
  icon,
  onClick,
}) => (
  <Menu.Item onClick={onClick}>
    <Menu.Icon>
      <Symbol icon={icon} />
    </Menu.Icon>
    <Menu.Label>{children}</Menu.Label>
  </Menu.Item>
);

/** What can be put among the cards: gaps, and those that were hidden. */
export const AddMenu: FunctionComponent<{
  hidden: object[];
  onAdd: (kind: 'break' | 'spacer') => void;
  onShow: (id: string) => void;
}> = ({ hidden, onAdd, onShow }) => {
  const page = useContext(PageObjectContext);

  return (
    <Menu.Root size={useSizeClass()}>
      <Menu.Trigger
        aria-label={t(($) => $.add)}
        render={
          <Button.Root
            className="cards-add"
            shape="circle"
            size="small"
            variant="bordered-secondary"
          />
        }
      >
        <Button.Icon>
          <Symbol icon={sfPlus} />
        </Button.Icon>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Item
              icon={sfSquareDashed}
              onClick={() => onAdd('spacer')}
            >
              {t(($) => $.spacer)}
            </Item>
            <Item
              icon={sfArrowTurnDownLeft}
              onClick={() => onAdd('break')}
            >
              {t(($) => $.break)}
            </Item>
            {hidden.length > 0 ? (
              <>
                <Menu.Separator />
                <Menu.Group>
                  <Menu.GroupLabel>{t(($) => $.hiddenCards)}</Menu.GroupLabel>
                  {hidden.map((object) => (
                    <Item
                      key={getId(object)}
                      icon={getCardIcon(object).icon}
                      onClick={() => onShow(getId(object))}
                    >
                      {getObjectName(object, page)}
                    </Item>
                  ))}
                </Menu.Group>
              </>
            ) : null}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
};
