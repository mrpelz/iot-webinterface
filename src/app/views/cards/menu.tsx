import { sfCpu } from '@bradleyhodges/sfsymbols/sfCpu';
import { sfListBulletIndent } from '@bradleyhodges/sfsymbols/sfListBulletIndent';
import { sfPencil } from '@bradleyhodges/sfsymbols/sfPencil';
import {
  ContextualMenu,
  gridIcons,
  Symbol,
  SymbolIcon,
} from '@mrpelz/uikit-ish';
import { ComponentChildren, FunctionComponent } from 'preact';
import { useContext, useMemo } from 'preact/hooks';

import { getId } from '../../api.js';
import { EditingContext } from '../../hooks/use-card-layout.js';
import { RouteContext } from '../../hooks/use-route.js';
import { api } from '../../main.js';
import { getHierarchyRoute } from '../../state/navigation.js';
import { pushRoute } from '../../state/stacks.js';
import { getLabel } from '../../state/translation.js';
import { getDetailsKind } from '../details/kind.js';

export const MenuItem: FunctionComponent<{
  i18nKey: string;
  icon: SymbolIcon;
  onClick: () => void;
}> = ({ i18nKey, icon, onClick }) => (
  <ContextualMenu.Item onClick={onClick}>
    <ContextualMenu.Icon>
      <Symbol icon={icon} />
    </ContextualMenu.Icon>
    <ContextualMenu.Label>{getLabel(i18nKey)}</ContextualMenu.Label>
  </ContextualMenu.Item>
);

/**
 * What else can be done with a card, by a long press or a right click. Not for
 * those with a slider, where a finger resting on it is about to drag.
 */
export const CardMenu: FunctionComponent<{
  items?: ComponentChildren;
  object: object;
}> = ({ children, items, object }) => {
  const [isEditing, setEditing] = useContext(EditingContext);
  const { route } = useContext(RouteContext);

  const id = getId(object);
  const [path, device] = useMemo(() => {
    const devicePath = api.findDevicePath(id);

    return [
      api.findPath(id),
      devicePath && api.getObject([...devicePath.slice(0, -1), 'device']),
    ];
  }, [id]);

  return (
    <ContextualMenu.Root disabled={isEditing}>
      <ContextualMenu.Trigger
        className="card-menu-trigger"
        nativeButton={false}
        // what can be pressed or focused is in the card
        render={
          <div
            role="group"
            tabIndex={-1}
          />
        }
      >
        {children}
      </ContextualMenu.Trigger>
      <ContextualMenu.Portal>
        <ContextualMenu.Backdrop />
        <ContextualMenu.Positioner align="start">
          <ContextualMenu.Popup>
            {items ? (
              <>
                {items}
                <ContextualMenu.Separator />
              </>
            ) : null}
            {getDetailsKind(object) === 'page' && route !== id ? (
              <MenuItem
                i18nKey="details"
                icon={gridIcons.drillIn}
                onClick={() => pushRoute(id)}
              />
            ) : null}
            {device ? (
              <MenuItem
                i18nKey="device"
                icon={sfCpu}
                onClick={() => pushRoute(getId(device))}
              />
            ) : null}
            {path ? (
              <MenuItem
                i18nKey="showInHierarchy"
                icon={sfListBulletIndent}
                onClick={() => pushRoute(getHierarchyRoute(path))}
              />
            ) : null}
            <ContextualMenu.Separator />
            <MenuItem
              i18nKey="editCards"
              icon={sfPencil}
              onClick={() => setEditing(true)}
            />
          </ContextualMenu.Popup>
        </ContextualMenu.Positioner>
      </ContextualMenu.Portal>
    </ContextualMenu.Root>
  );
};
