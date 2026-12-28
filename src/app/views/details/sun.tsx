import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';

import { useSun } from '../../hooks/use-sun.js';
import { TSun } from '../../objects.js';
import { locale$, t } from '../../state/translation.js';
import { DetailItem } from '../items.js';

const getAngleLabel = (degrees?: number | null) =>
  typeof degrees === 'number'
    ? `${degrees.toLocaleString(locale$.value, { maximumFractionDigits: 1 })}°`
    : null;

export const Sun: FunctionComponent<{ sun: TSun }> = ({ sun }) => {
  const { azimuth, elevation, phase } = useSun(sun);

  return (
    <List.Root>
      <List.Section>
        <List.Group>
          <DetailItem i18nKey="phase">
            {typeof elevation === 'number' ? t(($) => $[phase]) : null}
          </DetailItem>
          <DetailItem i18nKey="elevation">
            {getAngleLabel(elevation)}
          </DetailItem>
          <DetailItem i18nKey="azimuth">{getAngleLabel(azimuth)}</DetailItem>
        </List.Group>
      </List.Section>
    </List.Root>
  );
};
