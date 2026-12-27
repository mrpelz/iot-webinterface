import { FunctionComponent } from 'preact';
import { useMemo } from 'preact/hooks';

import { getRoomName } from '../../state/navigation.js';
import { CardSection } from '../cards/main.js';

/** What a group consists of, room by room. */
export const Members: FunctionComponent<{ objects: object[] }> = ({
  objects,
}) => {
  const rooms = useMemo(
    () =>
      Map.groupBy(objects, (object) =>
        getRoomName((object as { $path?: PropertyKey[] }).$path),
      ),
    [objects],
  );

  return Array.from(rooms, ([room, members]) => (
    <CardSection
      key={room}
      i18nKey={room}
      objects={members}
    />
  ));
};
