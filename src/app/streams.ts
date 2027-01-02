import { Camera, cameras } from './cameras.js';
import { getName } from './state/translation.js';

// those of the household, guests and strangers come and go
const members = ['mrpelz', 'tsia'] as const;

export const streamKinds = ['camera', 'tracker', 'person'] as const;

/** A stream which can be chosen to be shown somewhere. */
export type StreamSource = { id: string } & (
  | { camera: Camera; kind: 'camera' }
  | { camera: Camera; kind: 'tracker' }
  | { kind: 'person'; person: (typeof members)[number] }
);

/** All there are, in the order they are offered. */
export const streamSources: readonly StreamSource[] = [
  ...cameras.map((camera) => ({
    camera,
    id: `camera.${camera.name}`,
    kind: 'camera' as const,
  })),
  ...cameras.map((camera) => ({
    camera,
    id: `tracker.${camera.trackerName}`,
    kind: 'tracker' as const,
  })),
  ...members.map((person) => ({
    id: `person.${person}`,
    kind: 'person' as const,
    person,
  })),
];

/** What is shown as long as nothing else has been chosen. */
export const cameraStreams: readonly string[] = streamSources
  .filter(({ kind }) => kind === 'camera')
  .map(({ id }) => id);

/** Those that have been chosen, in that order. */
export const getStreamSources = (ids: readonly string[]): StreamSource[] =>
  ids.flatMap((id) => streamSources.find((source) => source.id === id) ?? []);

/** What it shows: someone, or the rooms. */
export const getStreamName = (source: StreamSource): string =>
  source.kind === 'person'
    ? getName(source.person)
    : source.camera.rooms.map((room) => getName(room)).join(', ');

/** Its technical name, which tells cameras of the same room apart. */
export const getStreamKey = (source: StreamSource): string | undefined => {
  switch (source.kind) {
    case 'camera': {
      return source.camera.name;
    }
    case 'tracker': {
      return source.camera.trackerName;
    }
    default: {
      return undefined;
    }
  }
};

export const getFullStreamName = (source: StreamSource): string =>
  [getStreamName(source), getStreamKey(source) ?? []].flat().join(' · ');
