import { ComponentChildren, FunctionComponent } from 'preact';

import { serialized } from '../api.js';
import { getPersonStream } from '../cameras.js';
import { useTypedEmitter } from '../hooks/use-api.js';
import { useHeld } from '../hooks/use-held.js';
import {
  getDoubtLabel,
  getPersonName,
  getPlaceLabel,
  Person,
} from '../hooks/use-people.js';
import { useDateFromEpoch, useElapsedLabel } from '../hooks/use-time-label.js';
import { TTrackedPerson } from '../objects.js';
import { building$ } from '../state/navigation.js';
import { getName, locale$, t } from '../state/translation.js';
import { NBSP } from '../util/string.js';
import { Key, ObjectName } from './key.js';
import { Stream } from './stream.js';

// not to end and start again as someone walks past a corner
const HOLD_TIME = 10_000;

/** What the tracker knows about someone, `null` if it can't be told. */
type Sighting = {
  activity: string | null;
  areas: string[];
  /** Those which see them right now. */
  cameras: string[];
  confidence: number | null;
  heightM: number | null;
  room: string | null;
  seen: boolean;
  /** Since when they are in there. */
  since: number | null;
};

export const getHeightLabel = (heightM: number): string =>
  `${heightM.toLocaleString(locale$.value, { maximumFractionDigits: 2 })}${NBSP}m`;

/** Someone followed through all cameras, and what is known about them. */
const PersonPicture: FunctionComponent<{
  isAway?: boolean;
  sighting: Sighting;
  src?: string;
  title: ComponentChildren;
}> = ({ isAway = false, sighting, src, title }) => {
  const { activity, cameras, confidence, heightM, seen, since } = sighting;

  const elapsed = useElapsedLabel(useDateFromEpoch(since ?? undefined));
  const place = isAway ? t(($) => $.away) : getPlaceLabel(sighting);

  const facts = [
    // that is told by the place already
    isAway || seen ? [] : t(($) => $.outOfSight),
    seen && activity ? getName(activity) : [],
    typeof heightM === 'number' ? getHeightLabel(heightM) : [],
    getDoubtLabel(confidence) ?? [],
  ].flat();

  return (
    <Stream
      isPortrait
      src={src}
      subtitle={[place, elapsed ?? []].flat().join(' · ')}
      title={title}
    >
      {facts.join(' · ')}
      {cameras.length > 0 ? <Key>{cameras.join(', ')}</Key> : null}
    </Stream>
  );
};

/** The stream of a member of the household, while a camera sees them. */
export const usePersonStream = (person: TTrackedPerson): string | undefined => {
  const { value: isSeen = false } = useTypedEmitter(serialized(person.seen));
  const { value: name } = useTypedEmitter(serialized(person.name));

  const isRunning = useHeld(isSeen, HOLD_TIME);

  return isRunning && name ? getPersonStream(name) : undefined;
};

/** A member of the household, and what is known about them. */
export const PersonStream: FunctionComponent<{ person: TTrackedPerson }> = ({
  person,
}) => {
  const { value: activity } = useTypedEmitter(serialized(person.activity));
  const { value: areas } = useTypedEmitter(serialized(person.areas));
  const { value: awaySince } = useTypedEmitter(serialized(person.awaySince));
  const { value: cameras } = useTypedEmitter(serialized(person.cameras));
  const { value: confidence } = useTypedEmitter(serialized(person.confidence));
  const { value: heightM } = useTypedEmitter(serialized(person.heightM));
  const { value: isHome } = useTypedEmitter(serialized(person.home));
  const { value: isSeen } = useTypedEmitter(serialized(person.seen));
  const { value: room } = useTypedEmitter(serialized(person.room));
  const { value: since } = useTypedEmitter(serialized(person.since));

  const isAway = isHome === false;

  return (
    <PersonPicture
      isAway={isAway}
      src={usePersonStream(person)}
      title={<ObjectName object={person} />}
      sighting={{
        activity: activity ?? null,
        areas: (areas ?? []) as string[],
        cameras: (cameras ?? []) as string[],
        confidence: confidence ?? null,
        heightM: heightM ?? null,
        room: room ?? null,
        seen: Boolean(isSeen),
        since: (isAway ? awaySince : since) ?? null,
      }}
    />
  );
};

type SeenPerson = Omit<Sighting, 'seen'> & Person & { key: string };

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
          <PersonPicture
            key={person.key}
            sighting={{ ...person, seen: true }}
            src={getPersonStream(person.name ?? person.key)}
            title={getPersonName(person)}
          />
        ))}
    </>
  );
};
