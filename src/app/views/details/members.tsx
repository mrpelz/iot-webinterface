import { Level } from '@iot/iot-monolith/tree';
import { FunctionComponent } from 'preact';
import { useMemo } from 'preact/hooks';

import { AnyObject, LevelObject, serialized } from '../../api.js';
import { getRoomName } from '../../state/navigation.js';
import { CardSection } from '../cards/main.js';

/** What a group consists of, room by room. */
export const Members: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  objects: AnyObject[];
}> = ({ objects }) => {
  const rooms = useMemo(
    () =>
      Map.groupBy(objects, (object) =>
        getRoomName(serialized(object as LevelObject[Level.PROPERTY]).$path),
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
