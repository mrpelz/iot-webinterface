import './props.css';

import { VNode } from 'preact';

import { getCardIcon } from '../../icons.js';
import { ObjectName } from '../key.js';

/**
 * What all cards of an object have in common: its name and its icon. The name
 * takes two lines at most, or just one above e.g. a bar.
 */
export const getCardProps = (
  object: object,
  titleLines: 1 | 2 = 2,
): ReturnType<typeof getCardIcon> & { label: VNode } => {
  const name = <ObjectName object={object} />;

  return {
    ...getCardIcon(object),
    label: titleLines === 2 ? <span className="card-name">{name}</span> : name,
  };
};
