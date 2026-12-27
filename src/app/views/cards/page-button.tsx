import { Card, gridIcons, SymbolIcon } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useContext } from 'preact/hooks';

import { getId } from '../../api.js';
import { RouteContext } from '../../hooks/use-route.js';
import { pushRoute } from '../../state/stacks.js';
import { getLabel } from '../../state/translation.js';
import { hasDetails } from '../details/has-details.js';

/**
 * Opens the page of what a card shows, unless the card is on that page. Cards
 * without a switch have it at the top, for their value to have more room.
 */
export const PageButton: FunctionComponent<{
  atTop?: boolean;
  object: object;
}> = ({ atTop = false, object }) => {
  const { route } = useContext(RouteContext);
  const id = getId(object);

  if (route === id || !hasDetails(object)) return null;

  return (
    <Card.CornerButton
      aria-label={getLabel('details')}
      corner={atTop ? 'top-trailing' : 'bottom-trailing'}
      icon={gridIcons.drillIn}
      onClick={() => pushRoute(id)}
    />
  );
};

/** Something is wrong with what a card shows, its page tells more. */
export const WarningButton: FunctionComponent<{
  i18nKey: string;
  icon: SymbolIcon;
  object: object;
}> = ({ i18nKey, icon, object }) => {
  const { route } = useContext(RouteContext);
  const id = getId(object);

  return (
    <Card.CornerButton
      aria-label={getLabel(i18nKey)}
      className="card-warning"
      corner="top-trailing"
      icon={icon}
      onClick={() => {
        if (route !== id) pushRoute(id);
      }}
    />
  );
};
