import { Card, forwardClick, gridIcons, SymbolIcon } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useContext } from 'preact/hooks';

import { AnyObject, getId } from '../../api.js';
import { RouteContext } from '../../hooks/use-route.js';
import { pushRoute } from '../../state/stacks.js';
import { getLabel, getTranslation } from '../../state/translation.js';
import { getDetailsKind } from '../details/kind.js';
import { Details } from '../details/main.js';
import { ObjectName } from '../key.js';
import { Layer } from '../layer.js';
import { GroupList, useMembers } from './group.js';

/** For cards with nothing to be switched: a press on them opens the details. */
export const openDetails = forwardClick('.card-details, .card-warning');

/**
 * Opens the details of what a card shows, unless the card is on their page.
 * Cards without a switch have it at the top, for their value to have more room.
 */
export const DetailsButton: FunctionComponent<{
  atTop?: boolean;
  object: object;
}> = ({ atTop = false, object }) => {
  const { route } = useContext(RouteContext);
  const id = getId(object);
  const kind = getDetailsKind(object);

  const members = useMembers(object);

  if (route === id || !kind) return null;

  const corner = atTop ? 'top-trailing' : 'bottom-trailing';

  if (kind === 'layer' || members.length > 0) {
    return (
      <Layer
        title={<ObjectName object={object} />}
        trigger={
          <Card.CornerButton
            className="card-details"
            corner={corner}
            icon={gridIcons.open}
            aria-label={getLabel(
              members.length > 0 ? 'showMembers' : 'details',
            )}
          />
        }
      >
        {(close) =>
          members.length > 0 ? (
            <GroupList
              group={object}
              members={members}
              onLeave={close}
            />
          ) : (
            <Details object={object as AnyObject} />
          )
        }
      </Layer>
    );
  }

  return (
    <Card.CornerButton
      aria-label={getLabel('details')}
      className="card-details"
      corner={corner}
      icon={gridIcons.drillIn}
      onClick={() => pushRoute(id)}
    />
  );
};

/** Something is wrong with what a card shows: what it is, and the details. */
export const WarningButton: FunctionComponent<{
  i18nKey: string;
  icon: SymbolIcon;
  object: object;
}> = ({ i18nKey, icon, object }) => (
  <Layer
    title={getLabel(i18nKey)}
    trigger={
      <Card.CornerButton
        aria-label={getLabel(i18nKey)}
        className="card-warning"
        corner="top-trailing"
        icon={icon}
      />
    }
  >
    <p className="layer-text">
      {getTranslation(`${i18nKey}Description`).value}
    </p>
    {getDetailsKind(object) === 'layer' ? (
      <Details object={object as AnyObject} />
    ) : null}
  </Layer>
);
