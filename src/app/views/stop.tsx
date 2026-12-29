import './stop.css';

import { ComponentChildren, createContext, FunctionComponent } from 'preact';
import { useContext } from 'preact/hooks';

type Name = 'all' | 'cards' | 'summary';

type CreateStop = (
  name: Name,
  children: ComponentChildren,
) => ComponentChildren;

const createNone: CreateStop = (_, children) => children;

/**
 * How to make a stop where something is that can be swiped up: by the groups
 * of a sheet or those of an island. Elsewhere, as on a page, there are none.
 */
export const StopContext = createContext(createNone);

/**
 * Up to its end, a sheet or an island is shown before the rest is swiped up.
 * Only around what is right in there: it's measured by what is next to it.
 */
export const Stop: FunctionComponent<{ name: Name }> = ({ children, name }) => (
  <>{useContext(StopContext)(name, children)}</>
);
