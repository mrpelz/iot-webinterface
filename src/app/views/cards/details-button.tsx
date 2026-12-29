import {
  Card,
  forwardClick,
  gridIcons,
  SymbolIcon,
  useCardAnchor,
} from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useContext } from 'preact/hooks';

import { AnyObject, getId } from '../../api.js';
import { RouteContext } from '../../hooks/use-route.js';
import { TextKey } from '../../i18n/main.js';
import { pushRoute } from '../../state/stacks.js';
import { getDescription, t } from '../../state/translation.js';
import { getDetailsKind } from '../details/kind.js';
import { Details } from '../details/main.js';
import { ObjectName } from '../key.js';
import { Layer } from '../layer.js';
import { GroupList, useMembers } from './group.js';

/**
 * For cards with nothing to be switched. The button in their corner takes the
 * presses on all of the card (`fill`), with this the card shows it, too.
 */
export const openDetails = forwardClick('[data-card-part=corner-button]');

/**
 * Opens the details of what a card shows, unless the card is on their page.
 * Cards without a switch have it at the top, for their value to have more room.
 */
export const DetailsButton: FunctionComponent<{
  atTop?: boolean;
  /** Whether it takes the presses on all of the card. */
  fill?: boolean;
  object: object;
}> = ({ atTop = false, fill = atTop, object }) => {
  const card = useCardAnchor();
  const { route } = useContext(RouteContext);
  const id = getId(object);
  const kind = getDetailsKind(object);

  const members = useMembers(object);

  if (route === id || !kind) return null;

  const corner = atTop ? 'top-trailing' : 'bottom-trailing';

  if (kind === 'layer' || members.length > 0) {
    return (
      <Layer
        anchor={card}
        title={<ObjectName object={object} />}
        trigger={
          <Card.CornerButton
            corner={corner}
            fill={fill}
            icon={gridIcons.open}
            aria-label={t(
              ($) => $[members.length > 0 ? 'showMembers' : 'details'],
            )}
          />
        }
      >
        {members.length > 0 ? (
          <GroupList
            group={object}
            members={members}
          />
        ) : (
          <Details object={object as AnyObject} />
        )}
      </Layer>
    );
  }

  return (
    <Card.CornerButton
      aria-label={t(($) => $.details)}
      corner={corner}
      fill={fill}
      icon={gridIcons.drillIn}
      onClick={() => pushRoute(id)}
    />
  );
};

/** Something is wrong with what a card shows: what it is, and the details. */
export const WarningButton: FunctionComponent<{
  i18nKey: TextKey;
  icon: SymbolIcon;
  object: object;
}> = ({ i18nKey, icon, object }) => (
  <Layer
    anchor={useCardAnchor()}
    title={t(($) => $[i18nKey])}
    trigger={
      <Card.CornerButton
        fill
        aria-label={t(($) => $[i18nKey])}
        className="card-warning"
        corner="top-trailing"
        icon={icon}
      />
    }
  >
    <p className="layer-text">{getDescription(i18nKey)}</p>
    {getDetailsKind(object) === 'layer' ? (
      <Details object={object as AnyObject} />
    ) : null}
  </Layer>
);
