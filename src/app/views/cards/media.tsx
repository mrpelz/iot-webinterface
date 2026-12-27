import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { cardSizes, ControlCards } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { serialized } from '../../api.js';
import { useActuator } from '../../hooks/use-actuator.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import { TMediaDevice } from '../../objects.js';
import { getLabel } from '../../state/translation.js';
import { DetailsButton } from './details-button.js';
import { CardItem } from './item.js';
import { useCardProps } from './props.js';

// what else a projector tells than being on or off
const getTransition = (state?: string | null) => {
  if (state === 'warm-up') return 'warming';

  return state === 'cooling' ? 'cooling' : undefined;
};

export const MediaCard: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  device: TMediaDevice;
}> = ({ device }) => {
  // each only tells some of these
  const { isSocketConnected } = ensureKeys(device, 'isSocketConnected');
  const { masked } = ensureKeys(device, 'masked');
  const { state } = ensureKeys(device, 'state');
  const { value: isConnected } = useTypedEmitter(
    serialized(isSocketConnected?.main),
  );
  const { value: isMasked } = useTypedEmitter(serialized(masked?.main));
  const { value: stateValue } = useTypedEmitter(serialized(state?.main));

  const power = 'on' in device ? device.on : device.power;
  const {
    flip,
    isOn,
    states: [onLabel, offLabel],
  } = useActuator(power);

  const states = ((): [string, string] => {
    if (isConnected === false) {
      return [getLabel('offline'), getLabel('offline')];
    }

    const transition = getTransition(stateValue);
    if (transition) return [getLabel(transition), getLabel(transition)];

    return [isMasked ? getLabel('masked') : onLabel, offLabel];
  })();

  return (
    <CardItem
      object={device}
      supportedSizes={cardSizes.binaryControl}
    >
      <ControlCards.Switch
        {...useCardProps(device)}
        checked={isOn}
        states={states}
        onCheckedChange={flip}
      >
        <DetailsButton object={power} />
      </ControlCards.Switch>
    </CardItem>
  );
};
