import { Match, TExclude } from '@iot/iot-monolith/tree';
import { FunctionComponent, MouseEventHandler } from 'preact';
import { MutableRefObject } from 'preact/compat';
import {
  Dispatch,
  StateUpdater,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/hooks';

import { TSystem } from '../../../../common/types.js';
import { serialized } from '../../../api.js';
import { BlendOver } from '../../../components/blend-over.js';
import { BodyLarge } from '../../../components/controls.js';
import { Haptic } from '../../../components/haptic.js';
import { ForwardIcon } from '../../../components/icons.js';
import { NonBreaking, TabularNums } from '../../../components/text.js';
import { useTypedCollector, useTypedEmitter } from '../../../hooks/use-api.js';
import { useColorBody } from '../../../hooks/use-color-body.js';
import { useDelay } from '../../../hooks/use-delay.js';
import { useShortenedPath } from '../../../hooks/use-path.js';
import { useSwipe } from '../../../hooks/use-swipe.js';
import { useWheel } from '../../../hooks/use-wheel.js';
import { I18nKey } from '../../../i18n/main.js';
import { activeRoot$, pushRoute } from '../../../state/stacks.js';
import { Translation } from '../../../views/translation.js';
import { Cell } from '../main.js';

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
export type TBrightnessActuator = Match<
  {
    $: 'led' | 'ledGrouping';
  },
  TExclude,
  TSystem
>;

export const useWheelBrightness = (
  brightnessRef: MutableRefObject<number | undefined>,
  loadingRef: MutableRefObject<boolean | undefined>,
  setBrightness: (brightness: number) => void | undefined,
): ((delta: number) => void) =>
  useCallback(
    (delta) => {
      const { current: currentBrightness } = brightnessRef;
      const { current: currentLoading } = loadingRef;

      if (!setBrightness || currentLoading) return;

      const newValue =
        Math.round(
          Math.min(Math.max((currentBrightness || 0) + delta * 0.005, 0), 1) *
            100,
        ) / 100;

      if (newValue === currentBrightness) return;

      setBrightness(newValue);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setBrightness],
  );

export const useSwipeBrightness = (
  brightnessRef: MutableRefObject<number | undefined>,
  loadingRef: MutableRefObject<boolean | undefined>,
  setBrightness: (brightness: number) => void | undefined,
  setInteracting: Dispatch<StateUpdater<boolean>>,
): ((delta: number | undefined) => void) => {
  const startBrightnessRef = useRef<number | undefined>(undefined);

  return useCallback(
    (delta) => {
      const { current: currentBrightness } = brightnessRef;
      const { current: currentLoading } = loadingRef;

      if (currentBrightness === undefined || currentLoading || !setBrightness) {
        return;
      }

      if (delta === 0) {
        setInteracting(true);
        return;
      }

      if (delta === undefined) {
        startBrightnessRef.current = undefined;
        setInteracting(false);
        return;
      }

      const { current: startBrightness } = startBrightnessRef;

      const brightness =
        startBrightness === undefined ? currentBrightness : startBrightness;

      const newValue =
        Math.round(Math.min(Math.max(brightness + delta, 0), 1) * 100) / 100;

      if (newValue === currentBrightness) return;

      setBrightness(newValue);

      startBrightnessRef.current = brightness;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setBrightness],
  );
};

export const BrightnessLabel: FunctionComponent<{
  brightness: number | undefined;
  loading: boolean | undefined;
  value: boolean | undefined;
}> = ({ brightness, loading, value }) => (
  <NonBreaking>
    {useMemo(() => {
      if (value === undefined || brightness === undefined) return '?';
      return loading ? (
        '…'
      ) : (
        <TabularNums>{Math.round(brightness * 100)}%</TabularNums>
      );
    }, [brightness, loading, value])}
  </NonBreaking>
);

export const BrightnessActuator: FunctionComponent<{
  actuator: TBrightnessActuator;
  onClick?: () => void;
  title?: I18nKey;
}> = ({ actuator, onClick, title }) => {
  const value = useTypedEmitter(serialized(actuator.main)).value;

  const brightness = useTypedEmitter(serialized(actuator.brightness)).value;
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  const setBrightness = useTypedCollector(serialized(actuator.brightness));
  const brightnessRef = useRef(brightness);
  useEffect(() => {
    brightnessRef.current = brightness;
  }, [brightness]);

  const loading = useTypedEmitter(
    'actuatorStaleness' in actuator
      ? serialized(actuator.actuatorStaleness.loading)
      : undefined,
  ).value;
  const loadingRef = useRef(loading);
  useEffect(() => {
    loadingRef.current = loading;
  }, [loading]);

  const { $id, $path } = serialized(actuator);
  const handleClick = useCallback(() => pushRoute($id), [$id]);

  const flip = useTypedCollector(serialized(actuator.flip));
  const handleBodyClick = useCallback<MouseEventHandler<HTMLElement>>(
    (event) => {
      event.stopPropagation();

      if (onClick) {
        onClick();
        return;
      }

      flip?.(null);
    },
    [flip, onClick],
  );

  const [isInteracting, setInteracting] = useState(false);

  const handleWheel = useWheelBrightness(
    brightnessRef,
    loadingRef,
    setBrightness,
  );
  const handleSwipe = useSwipeBrightness(
    brightnessRef,
    loadingRef,
    setBrightness,
    setInteracting,
  );

  const refA = useRef<HTMLElement | null>(null);
  const refB = useRef<HTMLElement | null>(null);

  useWheel(refA, handleWheel, 100);
  useWheel(refB, handleWheel, 100);

  useSwipe(refA, handleSwipe, 50);
  useSwipe(refB, handleSwipe, 50);

  const name_ = useShortenedPath($path);
  const name = String(
    title ?? name_?.join(' ') ?? $path?.at(-1) ?? actuator.topic,
  );

  const ColorBody = useColorBody(
    BodyLarge,
    String(serialized(actuator).$path?.at(-1) ?? ''),
    actuator.topic,
  );

  const allowTransition = Boolean(useDelay(activeRoot$.value, 300, true));

  const label = (
    <BrightnessLabel
      brightness={brightness}
      loading={loading}
      value={value}
    />
  );

  const hasSubpage = actuator.$ === 'ledGrouping' || 'offTimer' in actuator;

  return (
    <Cell
      icon={hasSubpage ? <ForwardIcon height="1em" /> : undefined}
      title={
        <Translation
          capitalize={true}
          i18nKey={name}
        />
      }
      onClick={hasSubpage ? handleClick : handleBodyClick}
    >
      <BlendOver
        blendOver={brightness === null ? 0 : brightness}

        overlay={
          // eslint-disable-next-line react-hooks/static-components
          <ColorBody ref={refA}>
            {label}
            <Haptic />
          </ColorBody>
        }
        transition={
          allowTransition && brightness !== null && !loading && !isInteracting
        }
        onClick={hasSubpage ? handleBodyClick : undefined}
      >
        <BodyLarge ref={refB}>
          {label}
          <Haptic />
        </BodyLarge>
      </BlendOver>
    </Cell>
  );
};
