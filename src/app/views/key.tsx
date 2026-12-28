import './key.css';

import { Fragment, FunctionComponent } from 'preact';

import { useObjectName } from '../hooks/use-object-name.js';
import { isTechnical } from '../state/title.js';

/** A technical key, shown as it is. If it has to be wrapped, then at a dot. */
export const Key: FunctionComponent<{ children?: string }> = ({
  children = '',
}) => (
  <span className="key">
    {children.split('.').map((part, index) => (
      <Fragment key={index}>
        {index > 0 ? (
          <>
            .<wbr />
          </>
        ) : null}
        {part}
      </Fragment>
    ))}
  </span>
);

/** The name of an object, as a key if it only has a technical one. */
export const ObjectName: FunctionComponent<{ object: object }> = ({
  object,
}) => {
  const name = useObjectName(object);

  return isTechnical(object) ? <Key>{name}</Key> : <>{name}</>;
};
