import { ensureKeys } from '@mrpelz/misc-utils/oop';
import { FunctionComponent } from 'preact';
import { useMemo } from 'preact/hooks';

import { AnyObject, serialized } from '../../api.js';
import { Grid } from '../../components/grid.js';
import { Category } from '../category.js';
import { Control } from '../controls/main.js';
import { Translation } from '../translation.js';

export const GroupChildren: FunctionComponent<{
  object: AnyObject;
}> = ({ object }) => {
  const { offTimer } = ensureKeys(object, 'offTimer');

  const { inputs } = ensureKeys(object, 'inputs');
  const { outputs } = ensureKeys(object, 'outputs');
  const { lights } = ensureKeys(object, 'lights');

  const children = inputs ?? outputs ?? lights;

  const categorized = useMemo(() => {
    if (!children) return undefined;

    const result: Record<
      string,
      (
        | Exclude<typeof children, undefined>[number]
        | Exclude<typeof offTimer, undefined>
      )[]
    > = offTimer
      ? {
          timer: [offTimer],
        }
      : {};

    for (const child of children) {
      const group =
        'main' in child ? serialized(child.main).$path?.at(-3) : undefined;

      if (!group) continue;

      result[group] = result[group] ?? [];
      result[group].push(child);
    }

    return result;
  }, [children, offTimer]);

  if (!categorized) return null;

  return Object.entries(categorized).map(([key, items]) => (
    <Category
      key={key}
      header={
        <Translation
          capitalize={true}
          i18nKey={key}
        />
      }
    >
      <Grid>
        {items.map((item_) => {
          const child = serialized(item_);

          return (
            <Control
              key={child.$id}
              object={item_}
            />
          );
        })}
      </Grid>
    </Category>
  ));
};
