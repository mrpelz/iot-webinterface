import { FunctionComponent, RefObject } from 'preact';
import { useEffect, useRef } from 'preact/hooks';

import { AnyObject } from '../../api.js';
import { Details } from '../details/main.js';
import { Layer } from '../layer.js';
import { getMember } from './map-elements.js';
import type { MapScene } from './map-scene.js';

/** Keeps what gets the ref at a place on the map, or above someone. */
export const useLabel = <T extends HTMLElement>(
  scene: MapScene,
  place: Parameters<MapScene['addLabel']>[1],
): RefObject<T | null> => {
  const ref = useRef<T>(null);
  useEffect(() => {
    const { current: label } = ref;

    return label ? scene.addLabel(label, place) : undefined;
  }, [place, scene]);

  return ref;
};

export type NamedPerson = { isSeen: boolean; key: string; label: string };

/** The name of someone, above their head. */
const PersonName: FunctionComponent<{
  person: NamedPerson;
  scene: MapScene;
}> = ({ person: { isSeen, key, label }, scene }) => (
  <span
    ref={useLabel<HTMLSpanElement>(scene, key)}
    className="map-person"
    data-out-of-sight={isSeen ? undefined : ''}
  >
    {label}
  </span>
);

/** The same for someone living here, whose details it opens. */
const MemberName: FunctionComponent<{
  member: object;
  person: NamedPerson;
  scene: MapScene;
}> = ({ member, person: { isSeen, key, label }, scene }) => (
  <Layer
    title={label}
    trigger={
      <button
        ref={useLabel<HTMLButtonElement>(scene, key)}
        className="map-person"
        data-out-of-sight={isSeen ? undefined : ''}
        type="button"
      >
        {label}
      </button>
    }
  >
    <Details object={member as AnyObject} />
  </Layer>
);

export const PersonNames: FunctionComponent<{
  canBePressed: boolean;
  people: NamedPerson[];
  scene: MapScene;
}> = ({ canBePressed, people, scene }) => (
  <>
    {people.map((person) => {
      const member = canBePressed ? getMember(person.key) : undefined;

      return member ? (
        <MemberName
          key={person.key}
          member={member}
          person={person}
          scene={scene}
        />
      ) : (
        <PersonName
          key={person.key}
          person={person}
          scene={scene}
        />
      );
    })}
  </>
);
