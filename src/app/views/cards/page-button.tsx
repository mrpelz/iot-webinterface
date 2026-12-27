import { Card, gridIcons } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useContext } from 'preact/hooks';

import { getId } from '../../api.js';
import { RouteContext } from '../../hooks/use-route.js';
import { pushRoute } from '../../state/stacks.js';
import { getLabel } from '../../state/translation.js';
import { hasDetails } from '../details/has-details.js';

/** Opens the page of what a card shows, unless the card is on that page. */
export const PageButton: FunctionComponent<{ object: object }> = ({
  object,
}) => {
  const { route } = useContext(RouteContext);
  const id = getId(object);

  if (route === id || !hasDetails(object)) return null;

  return (
    <Card.CornerButton
      aria-label={getLabel('details')}
      corner="bottom-trailing"
      icon={gridIcons.drillIn}
      onClick={() => pushRoute(id)}
    />
  );
};
