import {
  List,
  ListReorderAnnouncement,
  Symbol,
  useCreateReorderHandle,
} from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { streamIcons } from '../../icons.js';
import { t } from '../../state/translation.js';
import {
  getStreamKey,
  getStreamName,
  getStreamSources,
  StreamSource,
  streamSources,
} from '../../streams.js';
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

const StreamItem: FunctionComponent<{
  handle: ReturnType<typeof useCreateReorderHandle>;
  source: StreamSource;
}> = ({ handle, source }) => {
  const key = getStreamKey(source);

  return (
    <List.Item
      dropName={source.id}
      reorderHandle={handle}
    >
      <List.Leading>
        <List.Image>
          <Symbol icon={streamIcons[source.kind]} />
        </List.Image>
      </List.Leading>
      <List.Content>
        <List.Title>{getStreamName(source)}</List.Title>
        {key ? (
          <List.Subtitle>
            <Key>{key}</Key>
          </List.Subtitle>
        ) : null}
      </List.Content>
      <List.Trailing>
        <List.Detail>{t(($) => $[source.kind])}</List.Detail>
        <List.Grabber />
      </List.Trailing>
    </List.Item>
  );
};

/** Which streams are shown, and in which order. All is done by dragging. */
export const StreamSelection: FunctionComponent<{
  ids: readonly string[];
  onChange: (ids: readonly string[]) => void;
}> = ({ ids, onChange }) => {
  const groups = {
    shown: getStreamSources(ids),
    // always in the same order, wherever they have been dropped
    // eslint-disable-next-line sort-keys
    notShown: streamSources.filter(({ id }) => !ids.includes(id)),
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
      <List.Group
        dropName={name}
        reorderHandle={handle}
      >
        {groups[name].length === 0 ? (
          <List.Item>
            <List.Content>
              <List.Detail>{t(($) => $.dragHere)}</List.Detail>
            </List.Content>
          </List.Item>
        ) : null}
        {groups[name].map((source) => (
          <StreamItem
            key={source.id}
            handle={handle}
            source={source}
          />
        ))}
      </List.Group>
    </List.Section>
  ));
};
