import './floor-plan.css';

import { FunctionComponent } from 'preact';
import { useEffect, useRef } from 'preact/hooks';

import { showFloorPlan } from './floor-plan-scene.js';

export const FloorPlan: FunctionComponent = () => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const { current: element } = ref;
    if (!element) return undefined;

    const showing = showFloorPlan(element);

    return () => {
      showing.then(({ remove }) => remove());
    };
  }, []);

  return (
    <div
      ref={ref}
      className="floor-plan"
    />
  );
};
