import './floor-plan.css';

import { FunctionComponent } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';

import { serialized } from '../../api.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import { getPersonName, Person } from '../../hooks/use-occupancy.js';
import { useIsShown } from '../../hooks/use-route.js';
import { building$ } from '../../state/navigation.js';
import { showFloorPlan } from './floor-plan-scene.js';

type SeenPerson = Person & {
  key: string;
  position: { x: number; y: number } | null;
};

/** Everyone a camera sees right now: of others, only the room is known. */
const usePeopleOnMap = () => {
  const { value } = useTypedEmitter(
    serialized(building$.value?.floorplanTracker.people.main),
  );

  return useMemo(
    () =>
      ((value ?? []) as SeenPerson[]).flatMap((person: SeenPerson) =>
        person.position
          ? {
              key: person.key,
              kind: person.kind,
              label: getPersonName(person),
              x: person.position.x,
              y: person.position.y,
            }
          : [],
      ),
    [value],
  );
};

export const FloorPlan: FunctionComponent<{ isRotating?: boolean }> = ({
  isRotating = false,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [scene, setScene] =
    useState<Awaited<ReturnType<typeof showFloorPlan>>>();

  useEffect(() => {
    const { current: element } = ref;
    if (!element) return undefined;

    const showing = showFloorPlan(element, isRotating);
    showing.then(setScene);

    return () => {
      showing.then(({ remove }) => remove());
    };
  }, [isRotating]);

  const people = usePeopleOnMap();
  const isShown = useIsShown();

  useEffect(() => {
    if (isShown) scene?.setPeople(people);
  }, [isShown, people, scene]);

  return (
    <div
      ref={ref}
      className="floor-plan"
    />
  );
};
