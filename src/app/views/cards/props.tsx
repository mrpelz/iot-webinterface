import { VNode } from 'preact';

import { getCardIcon } from '../../icons.js';
import { ObjectName } from '../key.js';

/** What all cards of an object have in common: its name and its icon. */
export const getCardProps = (
  object: object,
): ReturnType<typeof getCardIcon> & { label: VNode } => ({
  ...getCardIcon(object),
  label: <ObjectName object={object} />,
});
