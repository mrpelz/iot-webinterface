import { sfClock } from '@bradleyhodges/sfsymbols/sfClock';
import { sfMinus } from '@bradleyhodges/sfsymbols/sfMinus';
import { sfPlus } from '@bradleyhodges/sfsymbols/sfPlus';
import {
  List,
  ListReorderAnnouncement,
  Symbol,
  useCreateReorderHandle,
} from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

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

/** Moves a row to the other group, without having to drag it there. */
const MoveButton: FunctionComponent<{
  isShown: boolean;
  name: string;
  onClick: () => void;
}> = ({ isShown, name, onClick }) => (
  <List.EditButton
    aria-label={[name, t(($) => $[isShown ? 'remove' : 'add'])].join(': ')}
    tint={`var(--color-ui-system-${isShown ? 'red' : 'green'})`}
    onClick={onClick}
  >
    <Symbol icon={isShown ? sfMinus : sfPlus} />
  </List.EditButton>
);

/** The clock always is the first one, so it has neither grabber nor handle. */
type Clock = {
  isShown: boolean;
  onChange: (isShown: boolean) => void;
};

const ClockItem: FunctionComponent<Clock> = ({ isShown, onChange }) => (
  <List.Item dropName="clock">
    <List.Leading>
      <MoveButton
        isShown={isShown}
        name={t(($) => $.clock)}
        onClick={() => onChange(!isShown)}
      />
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
  isShown: boolean;
  onMove: () => void;
  tile: Tile;
}> = ({ handle, isShown, onMove, tile }) => {
  const name = getTileName(tile);
  const key = tile.kind === 'info' ? undefined : getStreamKey(tile);

  return (
    <List.Item
      dropName={tile.id}
      reorderHandle={handle}
    >
      <List.Leading>
        <MoveButton
          isShown={isShown}
          name={name}
          onClick={onMove}
        />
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
        <List.Title>{name}</List.Title>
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

/**
 * Which tiles are shown, and in which order: by dragging, or by the button of a
 * row, which puts it last.
 */
export const TileSelection: FunctionComponent<{
  clock?: Clock;
  ids: readonly string[];
  onChange: (ids: readonly string[]) => void;
  /** All there are to choose from. */
  tiles: readonly Tile[];
}> = ({ clock, ids, onChange, tiles }) => {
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

  return (['shown', 'notShown'] as const).map((name) => {
    const isShown = name === 'shown';

    return (
      <List.Section
        key={name}
        // not a layer of its own, as a row is dragged above the other section
        style={{ contentVisibility: 'visible' }}
      >
        <List.Header>
          <Readable render={<List.Title />}>{t(($) => $[name])}</Readable>
        </List.Header>
        <List.Group>
          {clock?.isShown === isShown ? <ClockItem {...clock} /> : null}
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
                isShown={isShown}
                tile={tile}
                onMove={() =>
                  onChange(
                    isShown
                      ? ids.filter((id) => id !== tile.id)
                      : [...ids, tile.id],
                  )
                }
              />
            ))}
          </List.DropGroup>
        </List.Group>
      </List.Section>
    );
  });
};
