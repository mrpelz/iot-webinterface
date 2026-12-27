import { ColorPicker, formatColor, List, parseColor } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useId } from 'preact/hooks';

import { serialized } from '../../api.js';
import { useTypedCollector, useTypedEmitter } from '../../hooks/use-api.js';
import { useDraft } from '../../hooks/use-draft.js';
import { TRGBLight } from '../../objects.js';
import { getLabel } from '../../state/translation.js';
import { Layer } from '../layer.js';

type Color = Record<'b' | 'g' | 'r', number>;

// the light has shares, the picker bytes
const MAX = 255;

/** The color of an RGB light, picked from a grid, a spectrum or by sliders. */
export const ColorItem: FunctionComponent<{ light: TRGBLight }> = ({
  light,
}) => {
  const id = useId();

  const { value } = useTypedEmitter(serialized(light.main));
  const [{ b, g, r }, setColor] = useDraft(
    (value ?? { b: 0, g: 0, r: 0 }) as Color,
    useTypedCollector(serialized(light.main)),
  );

  const color = formatColor({
    a: 1,
    b: Math.round(b * MAX),
    g: Math.round(g * MAX),
    r: Math.round(r * MAX),
  });

  return (
    <List.Item>
      <List.Content>
        <List.Title id={id}>{getLabel('color')}</List.Title>
      </List.Content>
      <List.Trailing>
        <Layer
          title={getLabel('color')}
          trigger={
            <ColorPicker.Well
              aria-labelledby={id}
              color={color}
            />
          }
        >
          <ColorPicker.Root
            value={color}
            onValueChange={(next) => {
              const picked = parseColor(next);

              setColor({
                b: picked.b / MAX,
                g: picked.g / MAX,
                r: picked.r / MAX,
              });
            }}
          >
            <ColorPicker.Panel>
              <ColorPicker.Modes>
                <ColorPicker.Mode value="grid">
                  {getLabel('grid')}
                </ColorPicker.Mode>
                <ColorPicker.Mode value="spectrum">
                  {getLabel('spectrum')}
                </ColorPicker.Mode>
                <ColorPicker.Mode value="sliders">
                  {getLabel('sliders')}
                </ColorPicker.Mode>
              </ColorPicker.Modes>
              <ColorPicker.View value="grid">
                <ColorPicker.Grid />
              </ColorPicker.View>
              <ColorPicker.View value="spectrum">
                <ColorPicker.Spectrum />
              </ColorPicker.View>
              <ColorPicker.View value="sliders">
                <ColorPicker.Sliders
                  blueLabel={getLabel('blue')}
                  greenLabel={getLabel('green')}
                  redLabel={getLabel('red')}
                />
              </ColorPicker.View>
            </ColorPicker.Panel>
          </ColorPicker.Root>
        </Layer>
      </List.Trailing>
    </List.Item>
  );
};
