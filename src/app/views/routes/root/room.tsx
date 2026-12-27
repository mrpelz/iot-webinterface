import { FunctionComponent } from 'preact';
import { useMemo } from 'preact/hooks';

import { serialized } from '../../../api.js';
import { Grid } from '../../../components/grid.js';
import { globalProperties } from '../../../state/global-properties.js';
import { roomProperties } from '../../../state/room-properties.js';
import { Category } from '../../../views/category.js';
import { Translation } from '../../../views/translation.js';
import { Control } from '../../controls/main.js';

export const Room: FunctionComponent<{
  properties$:
    ReturnType<typeof roomProperties> | ReturnType<typeof globalProperties>;
}> = ({
  children,
  properties$: {
    value: { lights, rest, scenes, security, sensors, timers },
  },
}) => {
  const restControls = useMemo(
    // eslint-disable-next-line new-cap
    () => rest.map((object) => Control({ object })).filter(Boolean),
    [rest],
  );

  return (
    <>
      {children}
      {security.length > 0 ? (
        <Category
          header={
            <Translation
              capitalize={true}
              i18nKey="security"
            />
          }
        >
          <Grid>
            {security.map((item) => (
              <Control
                key={serialized(item).$id}
                object={item}
              />
            ))}
          </Grid>
        </Category>
      ) : null}
      {sensors.length > 0 ? (
        <Category
          header={
            <Translation
              capitalize={true}
              i18nKey="sensors"
            />
          }
        >
          <Grid>
            {sensors.map((item) => (
              <Control
                key={serialized(item).$id}
                object={item}
              />
            ))}
          </Grid>
        </Category>
      ) : null}
      {lights.length > 0 ? (
        <Category
          header={
            <Translation
              capitalize={true}
              i18nKey="lights"
            />
          }
        >
          <Grid>
            {lights.map((item) => (
              <Control
                key={serialized(item).$id}
                object={item}
              />
            ))}
          </Grid>
        </Category>
      ) : null}
      {scenes.length > 0 ? (
        <Category
          header={
            <Translation
              capitalize={true}
              i18nKey="scenes"
            />
          }
        >
          <Grid>
            {scenes.map((item) => (
              <Control
                key={serialized(item).$id}
                object={item}
              />
            ))}
          </Grid>
        </Category>
      ) : null}
      {timers.length > 0 ? (
        <Category
          header={
            <Translation
              capitalize={true}
              i18nKey="timers"
            />
          }
        >
          <Grid>
            {timers.map((item) => (
              <Control
                key={serialized(item).$id}
                object={item}
              />
            ))}
          </Grid>
        </Category>
      ) : null}
      {restControls.length > 0 ? (
        <Category
          header={
            <Translation
              capitalize={true}
              i18nKey="miscellaneous"
            />
          }
        >
          <Grid>{restControls.map((item) => item)}</Grid>
        </Category>
      ) : null}
    </>
  );
};
