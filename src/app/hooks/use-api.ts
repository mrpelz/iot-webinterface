/* eslint-disable @typescript-eslint/ban-ts-comment */
import {
  DEFAULT_MATCH_DEPTH,
  Match,
  TValueType,
  ValueType,
} from '@iot/iot-monolith/tree';
import {
  InteractionReference,
  InteractionType,
} from '@iot/iot-monolith/tree-serialization';
import { ReadonlySignal } from '@preact/signals';
import { useCallback, useEffect, useMemo } from 'preact/hooks';

import { TSystem } from '../../common/types.js';
import { api } from '../main.js';
import { useArray } from './use-array-compare.js';
import { useHookDebug } from './use-hook-debug.js';
import { usePromise, usePromisify } from './use-promise.js';
import { useAbortableSignalFactory } from './use-signal.js';

export const useCollector = <
  T extends InteractionReference<string, InteractionType.COLLECT>,
>(
  object?: T | undefined,
): ((value: unknown) => void) =>
  useMemo(() => api.collector$(object?.reference), [object]);

export const useEmitter = <
  T extends InteractionReference<string, InteractionType.EMIT>,
>(
  object?: T | undefined,
): ReadonlySignal<unknown> =>
  useAbortableSignalFactory<
    [Promise<T['reference']>],
    ReadonlySignal<unknown>,
    typeof api.emitter$
  >(
    useCallback((...args) => api.emitter$(...args), []),
    [usePromisify(object?.reference)],
  );

export const useIsInit = (): boolean =>
  usePromise(
    api.isInit.then(() => true),
    false,
  );

// @ts-ignore
export const useMatch = <
  P extends object,
  E,
  R extends object = TSystem,
  D extends number = typeof DEFAULT_MATCH_DEPTH,
>(
  pattern: P,
  exclude: E,
  root?: R,
  depth = DEFAULT_MATCH_DEPTH as D,
): Match<P, E, R, D>[] => {
  const isInit = useIsInit();

  return useArray(
    useMemo(
      () => (isInit ? api.match(pattern, exclude, root, depth) : []),
      [depth, exclude, isInit, pattern, root],
    ),
  );
};

export const useIsWebSocketOnline = (): ReadonlySignal<boolean> =>
  useAbortableSignalFactory(useCallback(() => api.isWebsocketOnline$, []));

export const useTypedCollector = <
  R extends string,
  S extends InteractionReference<R, InteractionType.COLLECT>,
  T extends ValueType,
>(object?: {
  setState: S;
  valueType: T;
}): ((value: TValueType[T]) => void) =>
  useMemo(() => api.typedCollector$(object), [object]);

export const useTypedCollectorEmitter = <
  R extends string,
  S extends InteractionReference<R, InteractionType.COLLECT>,
  T extends ValueType,
>(
  object?:
    | {
        setState: S;
        valueType: T;
      }
    | undefined,
): ReadonlySignal<TValueType[T] | undefined> => {
  useHookDebug('useTypedEmitter');

  return useAbortableSignalFactory<
    [
      object extends undefined
        ? undefined
        : Promise<Exclude<typeof object, undefined>>,
    ],
    ReadonlySignal<TValueType[T] | undefined>,
    typeof api.typedCollectorEmitter$
  >(
    useCallback((...args) => api.typedCollectorEmitter$(...args), []),
    [usePromisify(object)],
  );
};

export const useTypedEmitter = <
  R extends string,
  S extends InteractionReference<R, InteractionType.EMIT>,
  T extends ValueType,
>(
  object?:
    | {
        state: S;
        valueType: T;
      }
    | undefined,
): ReadonlySignal<TValueType[T] | undefined> => {
  useHookDebug('useTypedEmitter');

  return useAbortableSignalFactory<
    [
      object extends undefined
        ? undefined
        : Promise<Exclude<typeof object, undefined>>,
    ],
    ReadonlySignal<TValueType[T] | undefined>,
    typeof api.typedEmitter$
  >(
    useCallback((...args) => api.typedEmitter$(...args), []),
    [usePromisify(object)],
  );
};

/** The values of several objects at once, e.g. of all members of a group. */
export const useTypedEmitters = <
  R extends string,
  S extends InteractionReference<R, InteractionType.EMIT>,
  T extends ValueType,
>(
  objects: { state: S; valueType: T }[],
): (TValueType[T] | undefined)[] => {
  const objects_ = useArray(objects);

  const [signals, abort] = useMemo(() => {
    const abort_ = new AbortController();

    return [
      objects_.map((object) => api.typedEmitter$(object, abort_)),
      abort_,
    ] as const;
  }, [objects_]);

  useEffect(() => () => abort.abort(), [abort]);

  return signals.map(({ value }) => value);
};

export const useWebSocketCount = (): ReadonlySignal<number | undefined> =>
  useAbortableSignalFactory(
    useCallback((...args) => api.webSocketCount$(...args), []),
  );
