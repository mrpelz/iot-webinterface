import { useComputed, useSignal } from '@preact/signals';
import { ComponentChildren, FunctionComponent } from 'preact';

import type {
  Move,
  PersonMetadata,
  Redaction,
} from '../../common/stream-metadata.js';
import { serialized } from '../api.js';
import { getPersonStream } from '../cameras.js';
import { useTypedEmitter } from '../hooks/use-api.js';
import { useHeld } from '../hooks/use-held.js';
import {
  getDoubtLabel,
  getPersonName,
  getPictureFacts,
  getPlaceLabel,
  Person,
} from '../hooks/use-people.js';
import { getElapsedLabel } from '../hooks/use-time-label.js';
import { TTrackedPerson } from '../objects.js';
import { building$ } from '../state/navigation.js';
import { getName, locale$, t } from '../state/translation.js';
import { KnownMetadata } from '../util/stream-metadata.js';
import { Key, ObjectName } from './key.js';
import { Stream } from './stream.js';

// not to end and start again as someone walks past a corner
const HOLD_TIME = 10_000;

const getMoveLabel = ({ from, t: time, to }: Move) => {
  const [start, end] = [from, to].map((room) => getName(room ?? 'away'));
  const clock = new Date(time).toLocaleTimeString(locale$.value, {
    timeStyle: 'short',
  });

  return `${clock} ${start} → ${end}`;
};

/** Whether a camera sees them, and not just their last picture is shown. */
const isInPicture = ({ activity }: PersonMetadata) =>
  activity === 'standing' || activity === 'walking';

/** Where someone is, and for how long. */
const getPlaceLine = ({ t: now, view, whereabouts }: PersonMetadata) => {
  const { home, room, since } = whereabouts ?? {};

  return [
    home === false
      ? t(($) => $.away)
      : getPlaceLabel({
          areas: view?.areas ?? [],
          room: room ?? view?.room ?? null,
        }),
    since ? getElapsedLabel(now - since) : [],
  ]
    .flat()
    .join(' · ');
};

/** What else there is to tell about someone. */
const getFacts = (metadata: PersonMetadata) => {
  const { activity, maybe, view, whereabouts, who } = metadata;

  if (isInPicture(metadata)) {
    const { heightM = null, identityConfidence = 0 } = view ?? {};

    return [
      !who.uuid && maybe ? `${maybe.name}?` : [],
      getPictureFacts({ activity, heightM, identityConfidence, who }),
    ].flat();
  }

  return [
    // that is told by the place already
    whereabouts?.home === false ? [] : t(($) => $.outOfSight),
    // it's 0 if nothing can be said, then there is nothing to doubt
    getDoubtLabel(whereabouts?.confidence || undefined) ?? [],
  ].flat();
};

const getRedactionLabel = ({ reason }: Redaction) =>
  t(($) =>
    reason === 'checkUnavailable'
      ? $.privacyCheckUnavailable
      : $.hiddenForPrivacy,
  );

/** All that is told about someone, the first line is where they are. */
const getLines = (metadata: PersonMetadata) => {
  const { moves, view } = metadata;
  const facts = getFacts(metadata);

  return [
    getPlaceLine(metadata),
    ...moves.map((move) => getMoveLabel(move)),
    view?.redacted ? getRedactionLabel(view.redacted) : [],
    facts.length > 0 ? facts.join(' · ') : [],
  ].flat();
};

/**
 * Someone followed through all cameras. All that is told about them comes along
 * with the picture, so it always fits that.
 */
const PersonPicture: FunctionComponent<{
  src?: string;
  title: ComponentChildren;
}> = ({ src, title }) => {
  const metadata$ = useSignal<KnownMetadata>();

  // with every frame, but it's only shown anew if something has changed
  const text$ = useComputed(() =>
    metadata$.value?.kind === 'person'
      ? getLines(metadata$.value).join('\n')
      : undefined,
  );
  const camera$ = useComputed(() =>
    metadata$.value?.kind === 'person' && isInPicture(metadata$.value)
      ? metadata$.value.view?.camera
      : undefined,
  );

  const [place, ...lines] = text$.value?.split('\n') ?? [];

  return (
    <Stream
      isPortrait
      metadata$={metadata$}
      src={src}
      subtitle={src ? place : t(($) => $.outOfSight)}
      subtitles={text$.value}
      title={title}
    >
      {lines.map((line, index) => (
        <span key={index}>{line}</span>
      ))}
      {camera$.value ? <Key>{camera$.value}</Key> : null}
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

/** A member of the household. */
export const PersonStream: FunctionComponent<{ person: TTrackedPerson }> = ({
  person,
}) => (
  <PersonPicture
    src={usePersonStream(person)}
    title={<ObjectName object={person} />}
  />
);

type SeenPerson = Person & { key: string };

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
            src={getPersonStream(person.name ?? person.key)}
            title={getPersonName(person)}
          />
        ))}
    </>
  );
};
