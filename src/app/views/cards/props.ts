import { useObjectName } from '../../hooks/use-object-name.js';
import { getCardIcon } from '../../icons.js';
import { isTechnical } from '../../state/title.js';

/** What all cards of an object have in common: its name and its icon. */
export const useCardProps = (
  object: object,
): ReturnType<typeof getCardIcon> & { className?: string; label: string } => ({
  ...getCardIcon(object),
  className: isTechnical(object) ? 'card-technical' : undefined,
  label: useObjectName(object),
});
