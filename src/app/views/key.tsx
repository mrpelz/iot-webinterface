import './key.css';

import { FunctionComponent } from 'preact';

import { AnyObject } from '../api.js';
import { getObjectName, isTechnical } from '../state/title.js';

/** A technical key, shown as it is. */
export const Key: FunctionComponent = ({ children }) => (
  <span className="key">{children}</span>
);

/** The name of an object, as a key if it only has a technical one. */
export const ObjectName: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  object: AnyObject;
}> = ({ object }) => {
  const name = getObjectName(object);

  return isTechnical(object) ? <Key>{name}</Key> : <>{name}</>;
};
