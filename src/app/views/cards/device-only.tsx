import { Card, cardSizes, ControlCards } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useEffect, useRef } from 'preact/hooks';

import { serialized } from '../../api.js';
import { useTypedCollector, useTypedEmitter } from '../../hooks/use-api.js';
import { useDraft } from '../../hooks/use-draft.js';
import { TBuzzer, TRGBLight } from '../../objects.js';
import { getLabel, i18n$ } from '../../state/translation.js';
import { DetailsButton } from './details-button.js';
import { CardItem } from './item.js';
import { useCardProps } from './props.js';

// so far, no room uses what is shown here, only the device of the test room

const PERCENT = { style: 'percent' } as const;

const DEFAULT_FREQUENCY = 3750;
const MAX_FREQUENCY = 10_000;

type Color = Record<'b' | 'g' | 'r', number>;

const BLACK: Color = { b: 0, g: 0, r: 0 };
const WHITE: Color = { b: 1, g: 1, r: 1 };

const channels = [
  ['r', 'red', '#f00'],
  ['g', 'green', '#0f0'],
  ['b', 'blue', '#00f'],
] as const;

/**
 * What to switch on with, for what has no switch of its own: the value it had
 * before it was switched off.
 */
const useLastOn = <T,>(value: T, isOn: boolean, initial: T) => {
  const ref = useRef(initial);

  useEffect(() => {
    if (isOn) ref.current = value;
  }, [isOn, value]);

  return ref;
};

export const RGBCard: FunctionComponent<{ light: TRGBLight }> = ({ light }) => {
  const { translationLanguage, translationLocale } = i18n$.value;

  const { value } = useTypedEmitter(serialized(light.main));
  const [color, setColor] = useDraft(
    (value ?? BLACK) as Color,
    useTypedCollector(serialized(light.main)),
  );

  const isOn = Math.max(color.r, color.g, color.b) > 0;
  const lastOnRef = useLastOn(color, isOn, WHITE);

  return (
    <CardItem
      defaultSize="3x2"
      hasMenu={false}
      object={light}
      supportedSizes={['2x2', '3x2']}
    >
      <ControlCards.Light
        {...useCardProps(light)}
        checked={isOn}
        locale={translationLocale ?? translationLanguage}
        states={[getLabel('on'), getLabel('off')]}
        onCheckedChange={(checked) =>
          setColor(checked ? lastOnRef.current : BLACK)
        }
      >
        <Card.Channels>
          {channels.map(([channel, name, tint]) => (
            <Card.Channel
              key={channel}
              format={PERCENT}
              label={getLabel(name)}
              max={1}
              min={0}
              step={0.01}
              tint={tint}
              value={color[channel]}
              onValueChange={(share) =>
                setColor({ ...color, [channel]: share })
              }
            />
          ))}
        </Card.Channels>
        <DetailsButton object={light} />
      </ControlCards.Light>
    </CardItem>
  );
};

export const BuzzerCard: FunctionComponent<{ buzzer: TBuzzer }> = ({
  buzzer,
}) => {
  const { value } = useTypedEmitter(serialized(buzzer.main));
  const [frequency, setFrequency] = useDraft(
    typeof value === 'number' ? value : 0,
    useTypedCollector(serialized(buzzer.main)),
  );

  const isOn = frequency > 0;
  const lastOnRef = useLastOn(frequency, isOn, DEFAULT_FREQUENCY);

  return (
    <CardItem
      defaultSize="2x1"
      hasMenu={false}
      object={buzzer}
      supportedSizes={cardSizes.numericalControl}
    >
      <ControlCards.Slider
        {...useCardProps(buzzer)}
        checked={isOn}
        getValueText={(_, hertz) => (hertz ? `${hertz} Hz` : getLabel('off'))}
        max={MAX_FREQUENCY}
        value={frequency}
        onValueChange={(next) => setFrequency(Math.round(next))}
        onCheckedChange={(checked) =>
          setFrequency(checked ? lastOnRef.current : 0)
        }
      >
        <DetailsButton object={buzzer} />
      </ControlCards.Slider>
    </CardItem>
  );
};
