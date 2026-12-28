import { FunctionComponent } from 'preact';

import { serialized } from '../api.js';
import { getPersonStream } from '../cameras.js';
import { useTypedEmitter } from '../hooks/use-api.js';
import { useHeld } from '../hooks/use-held.js';
import { getPersonName, Person } from '../hooks/use-occupancy.js';
import { useTrackedPerson } from '../hooks/use-tracker.js';
import { TTrackedPerson } from '../objects.js';
import { building$ } from '../state/navigation.js';
import { getName } from '../state/translation.js';
import { ObjectName } from './key.js';
import { Stream } from './stream.js';

// not to end and start again as someone walks past a corner
const HOLD_TIME = 10_000;

/** A member of the household. While no camera sees them, it tells where they are. */
export const PersonStream: FunctionComponent<{ person: TTrackedPerson }> = ({
  person,
}) => {
  const { isHome, states } = useTrackedPerson(person);

  const { value: name } = useTypedEmitter(serialized(person.name));
  const { value: isSeen = false } = useTypedEmitter(serialized(person.seen));
  const isRunning = useHeld(isSeen, HOLD_TIME);

  return (
    <Stream
      isPortrait
      src={isRunning && name ? getPersonStream(name) : undefined}
      subtitle={states[isHome ? 0 : 1]}
      title={<ObjectName object={person} />}
    />
  );
};

type SeenPerson = Person & { key: string; room: string | null };

/** Everyone else, as long as a camera sees them. */
export const OtherPersonStreams: FunctionComponent = () => {
  const { value } = useTypedEmitter(
    serialized(building$.value?.floorplanTracker.people.main),
  );

  return (
    <>
      {((value ?? []) as SeenPerson[])
        .filter(({ kind }) => kind !== 'member')
        .map((person) => (
          <Stream
            key={person.key}
            isPortrait
            src={getPersonStream(person.name ?? person.key)}
            subtitle={person.room ? getName(person.room) : null}
            title={getPersonName(person)}
          />
        ))}
    </>
  );
};
