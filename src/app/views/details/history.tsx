/* eslint-disable react/no-unknown-property -- it doesn't know pointer events */
import './history.css';

import { epochs } from '@mrpelz/modifiable-date';
import { List, Tooltip } from '@mrpelz/uikit-ish';
import { AxisBottom, AxisLeft } from '@visx/axis';
import { scaleLinear, scaleTime } from '@visx/scale';
import { AreaClosed, LinePath } from '@visx/shape';
import { FunctionComponent } from 'preact';
import { useMemo, useRef, useState } from 'preact/hooks';

import { serialized } from '../../api.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import { getValueLabel } from '../../hooks/use-sensor.js';
import { useWidth } from '../../hooks/use-width.js';
import { TNumericSensor } from '../../objects.js';
import { getLabel, i18n$ } from '../../state/translation.js';

type Point = { time: number; value: number };

const HEIGHT = 180;
const MARGIN = { bottom: 20, left: 44, right: 4, top: 8 };

// how far the trend is drawn into the future: a straight line doesn't tell much
// about what's further away
const FORECAST = 15 * epochs.minute;

// sent as an object, by the time in ms
const getPoints = (input: unknown): Point[] =>
  Object.entries((input ?? {}) as Record<string, number>)
    .map(([time, value]) => ({ time: Number(time), value }))
    .toSorted((a, b) => a.time - b.time);

const getTime = ({ time }: Point) => time;
const getValue = ({ value }: Point) => value;

const getNearest = (points: Point[], time: number): number => {
  const next = points.findIndex((point) => point.time >= time);
  if (next === -1) return points.length - 1;

  const [before, after] = [points[next - 1], points[next]];

  return before && after && time - before.time < after.time - time
    ? next - 1
    : next;
};

const formatTime = (time: Date | number, seconds = false) =>
  new Date(time).toLocaleTimeString(
    i18n$.value.translationLocale ?? i18n$.value.translationLanguage,
    {
      hour: '2-digit',
      minute: '2-digit',
      second: seconds ? '2-digit' : undefined,
    },
  );

/** Pointed at, or by the arrow keys, it tells each value. */
const Chart: FunctionComponent<{
  getLabelOf: (value: number, hasUnit?: boolean) => string;
  points: Point[];
  trend: Point[];
}> = ({ getLabelOf, points, trend }) => {
  const ref = useRef<HTMLDivElement>(null);
  const pointRef = useRef<SVGCircleElement>(null);
  const width = useWidth(ref);

  const [selected, setSelected] = useState<number | undefined>(undefined);
  const point = selected === undefined ? undefined : points[selected];

  const { x, y } = useMemo(() => {
    const all = [...points, ...trend];
    const values = all.map(({ value }) => value);

    return {
      x: scaleTime({
        domain: [all.at(0)?.time ?? 0, all.at(-1)?.time ?? 0],
        range: [MARGIN.left, Math.max(MARGIN.left, width - MARGIN.right)],
      }),
      y: scaleLinear({
        domain: [Math.min(...values), Math.max(...values)],
        nice: 4,
        range: [HEIGHT - MARGIN.bottom, MARGIN.top],
      }),
    };
  }, [points, trend, width]);

  const ticks = y.ticks(4);

  const select = ({ clientX, currentTarget }: PointerEvent) => {
    const { left } = (currentTarget as Element).getBoundingClientRect();
    setSelected(getNearest(points, x.invert(clientX - left).getTime()));
  };

  const move = (event: KeyboardEvent) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();

    const step = event.key === 'ArrowLeft' ? -1 : 1;
    setSelected((old = points.length - 1) =>
      Math.min(points.length - 1, Math.max(0, old + step)),
    );
  };

  return (
    <>
      <div
        ref={ref}
        // a finger moves along the line instead of the sheet
        data-base-ui-swipe-ignore
        aria-label={getLabel('lastHour')}
        className="history"
        role="img"
        tabIndex={0}
        onBlur={() => setSelected(undefined)}
        onKeyDown={move}
        onPointerCancel={() => setSelected(undefined)}
        onPointerDown={select}
        onPointerLeave={() => setSelected(undefined)}
        onPointerMove={select}
      >
        <svg
          height={HEIGHT}
          width={width}
        >
          {ticks.map((tick) => (
            <line
              key={tick}
              className="history-grid"
              x1={MARGIN.left}
              x2={width - MARGIN.right}
              y1={y(tick)}
              y2={y(tick)}
            />
          ))}
          <AreaClosed
            className="history-area"
            data={points}
            x={(each) => x(getTime(each))}
            y={(each) => y(getValue(each))}
            yScale={y}
          />
          <LinePath
            className="history-line"
            data={points}
            x={(each) => x(getTime(each))}
            y={(each) => y(getValue(each))}
          />
          <LinePath
            className="history-trend"
            data={trend}
            x={(each) => x(getTime(each))}
            y={(each) => y(getValue(each))}
          />
          <AxisLeft
            hideAxisLine
            hideTicks
            left={MARGIN.left}
            scale={y}
            tickFormat={(value) => getLabelOf(Number(value), false)}
            tickValues={ticks}
          />
          <AxisBottom
            hideAxisLine
            hideTicks
            numTicks={4}
            scale={x}
            tickFormat={(time) => formatTime(time as Date)}
            top={HEIGHT - MARGIN.bottom}
          />
          {point ? (
            <>
              <line
                className="history-cursor"
                x1={x(point.time)}
                x2={x(point.time)}
                y1={MARGIN.top}
                y2={HEIGHT - MARGIN.bottom}
              />
              <circle
                ref={pointRef}
                className="history-point"
                cx={x(point.time)}
                cy={y(point.value)}
                r={5}
              />
            </>
          ) : null}
        </svg>
      </div>
      <Tooltip.Root open={Boolean(point)}>
        <Tooltip.Portal>
          <Tooltip.Positioner
            anchor={pointRef}
            className="history-tooltip"
          >
            <Tooltip.Popup>
              {point ? (
                <>
                  <span className="history-value">
                    {getLabelOf(point.value)}
                  </span>
                  {formatTime(point.time, true)}
                </>
              ) : null}
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>
    </>
  );
};

/** What a sensor measured within the last hour, and where that is heading. */
export const History: FunctionComponent<{
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  sensor: TNumericSensor;
}> = ({ sensor }) => {
  const {
    $,
    main: { unit },
    timeSeries: { linearRegression, main },
  } = sensor;

  const { value: history } = useTypedEmitter(serialized(main));
  const { value: prediction } = useTypedEmitter(
    serialized(linearRegression?.main),
  );

  const points = useMemo(() => getPoints(history), [history]);
  const last = points.at(-1)?.time ?? 0;
  const trend = useMemo(
    () =>
      getPoints(prediction).filter(
        ({ time }) => time > last && time <= last + FORECAST,
      ),
    [last, prediction],
  );

  // a line needs more than one
  if (points.length < 2) return null;

  return (
    <List.Item>
      <List.Span>
        <Chart
          points={points}
          trend={trend}
          getLabelOf={(value, hasUnit = true) =>
            getValueLabel($, value, hasUnit ? unit : undefined)
          }
        />
      </List.Span>
    </List.Item>
  );
};
