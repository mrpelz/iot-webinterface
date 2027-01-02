import { sfClock } from '@bradleyhodges/sfsymbols/sfClock';
import {
  List,
  ListReorderAnnouncement,
  Symbol,
  useCreateReorderHandle,
} from '@mrpelz/uikit-ish';
import { ComponentChildren, FunctionComponent } from 'preact';

import { infoIcons, streamIcons } from '../../icons.js';
import { t } from '../../state/translation.js';
import { getStreamKey } from '../../streams.js';
import { getTileName, getTiles, Tile } from '../../tiles.js';
import { Key } from '../key.js';
import { Readable } from '../readable.js';

/** For screen readers, as rows are moved by keyboard. */
const getAnnouncement = ({ items, position }: ListReorderAnnouncement) => {
  const names = items.join(', ');
  if (!position) return names;
  if (position.relation === 'empty') return names;

  const { relation, title = '' } = position;

  return t(($) => $[relation === 'after' ? 'movedAfter' : 'movedBefore'], {
    names,
    title,
  });
};

/** Always the first one, as it has neither a grabber nor a handle. */
export const ClockItem: FunctionComponent = () => (
  <List.Item dropName="clock">
    <List.Leading>
      <List.Image>
        <Symbol icon={sfClock} />
      </List.Image>
    </List.Leading>
    <List.Content>
      <List.Title>{t(($) => $.clock)}</List.Title>
    </List.Content>
    <List.Trailing>
      <List.Detail>{t(($) => $.info)}</List.Detail>
    </List.Trailing>
  </List.Item>
);

const TileItem: FunctionComponent<{
  handle: ReturnType<typeof useCreateReorderHandle>;
  tile: Tile;
}> = ({ handle, tile }) => {
  const key = tile.kind === 'info' ? undefined : getStreamKey(tile);

  return (
    <List.Item
      dropName={tile.id}
      reorderHandle={handle}
    >
      <List.Leading>
        <List.Image>
          <Symbol
            icon={
              tile.kind === 'info'
                ? infoIcons[tile.info]
                : streamIcons[tile.kind]
            }
          />
        </List.Image>
      </List.Leading>
      <List.Content>
        <List.Title>{getTileName(tile)}</List.Title>
        {key ? (
          <List.Subtitle>
            <Key>{key}</Key>
          </List.Subtitle>
        ) : null}
      </List.Content>
      <List.Trailing>
        <List.Detail>{t(($) => $[tile.kind])}</List.Detail>
        <List.Grabber />
      </List.Trailing>
    </List.Item>
  );
};

/** Which tiles are shown, and in which order. All is done by dragging. */
export const TileSelection: FunctionComponent<{
  /** A row which stays above those that are shown. */
  first?: ComponentChildren;
  ids: readonly string[];
  onChange: (ids: readonly string[]) => void;
  /** All there are to choose from. */
  tiles: readonly Tile[];
}> = ({ first, ids, onChange, tiles }) => {
  const groups = {
    shown: getTiles(ids),
    // always in the same order, wherever they have been dropped
    // eslint-disable-next-line sort-keys
    notShown: tiles.filter(({ id }) => !ids.includes(id)),
  };

  const handle = useCreateReorderHandle({
    getAnnouncement,
    onReorder: (change) => {
      const { shown } = List.reorder(groups, change, ({ id }) => id);
      onChange(shown.map(({ id }) => id));
    },
  });

  return (['shown', 'notShown'] as const).map((name) => (
    <List.Section key={name}>
      <List.Header>
        <Readable render={<List.Title />}>{t(($) => $[name])}</Readable>
      </List.Header>
      <List.Group>
        {name === 'shown' ? first : null}
        {groups[name].length === 0 ? (
          <List.Item>
            <List.Content>
              <List.Detail>{t(($) => $.dragHere)}</List.Detail>
            </List.Content>
          </List.Item>
        ) : null}
        {/* what's above it, stays there */}
        <List.DropGroup
          dropName={name}
          reorderHandle={handle}
        >
          {groups[name].map((tile) => (
            <TileItem
              key={tile.id}
              handle={handle}
              tile={tile}
            />
          ))}
        </List.DropGroup>
      </List.Group>
    </List.Section>
  ));
};
