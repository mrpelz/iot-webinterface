import { AnyObject, serialized } from '../../api.js';
import { getCardIcon } from '../../icons.js';
import { getObjectName, isTechnical } from '../../state/title.js';

/** What all cards of an object have in common: its name and its icon. */
export const getCardProps = (
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  object: AnyObject & { $: string },
): ReturnType<typeof getCardIcon> & { className?: string; label: string } => ({
  ...getCardIcon(serialized(object)),
  className: isTechnical(object) ? 'card-technical' : undefined,
  label: getObjectName(object),
});
