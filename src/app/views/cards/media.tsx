import { cardSizes } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { useMedia } from '../../hooks/use-media.js';
import { TMediaDevice } from '../../objects.js';
import { DetailsButton } from './details-button.js';
import { CardItem } from './item.js';
import { getCardProps } from './props.js';
import { SwitchedCard } from './switched.js';

export const MediaCard: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  device: TMediaDevice;
}> = ({ device }) => (
  <CardItem
    object={device}
    supportedSizes={cardSizes.binaryControl}
  >
    <SwitchedCard
      {...useMedia(device)}
      {...getCardProps(device)}
    >
      <DetailsButton object={device} />
    </SwitchedCard>
  </CardItem>
);
