import { Sheet } from '@mrpelz/uikit-ish';
import { createContext, FunctionComponent } from 'preact';
import { useContext, useLayoutEffect } from 'preact/hooks';

type SetHasStops = (hasStops: boolean) => void;

/** Tells a sheet whether there are stops in it, see `Layer`. */
export const HasStopsContext = createContext<SetHasStops | undefined>(
  undefined,
);

/**
 * The most important of what is in a sheet: it's opened up to its end, the rest
 * is swiped up. Anywhere else, there is nothing special about it.
 */
export const Stop: FunctionComponent<{ value: string }> = ({
  children,
  value,
}) => {
  const setHasStops = useContext(HasStopsContext);

  useLayoutEffect(() => {
    setHasStops?.(true);

    return () => setHasStops?.(false);
  }, [setHasStops]);

  return <Sheet.SnapGroup value={value}>{children}</Sheet.SnapGroup>;
};
