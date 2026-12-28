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
import { useMemo } from 'preact/hooks';

import { TSystem } from '../../common/types.js';
import { api } from '../main.js';
import { useArray } from './use-array-compare.js';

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
): ReadonlySignal<unknown> => api.emitter$(object?.reference);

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
): Match<P, E, R, D>[] =>
  useArray(
    useMemo(
      () => api.match(pattern, exclude, root, depth),
      [depth, exclude, pattern, root],
    ),
  );

export const useIsWebSocketOnline = (): ReadonlySignal<boolean> =>
  api.isWebsocketOnline$;

export const useTypedCollector = <
  R extends string,
  S extends InteractionReference<R, InteractionType.COLLECT>,
  T extends ValueType,
>(object?: {
  setState: S;
  valueType: T;
}): ((value: TValueType[T]) => void) =>
  useMemo(() => api.typedCollector$(object), [object]);

export const useTypedCollectorNullable = <
  R extends string,
  S extends InteractionReference<R, InteractionType.COLLECT>,
  T extends ValueType,
>(object?: {
  $isNullable: true;
  setState: S;
  valueType: T;
}): ((value: TValueType[T] | null) => void) =>
  useMemo(() => api.typedCollectorNullable$(object), [object]);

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
): ReadonlySignal<TValueType[T] | undefined> =>
  api.typedCollectorEmitter$(object);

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
): ReadonlySignal<TValueType[T] | undefined> => api.typedEmitter$(object);

/** The values of several objects at once, e.g. of all members of a group. */
export const useTypedEmitters = <
  R extends string,
  S extends InteractionReference<R, InteractionType.EMIT>,
  T extends ValueType,
>(
  objects: ({ state: S; valueType: T } | undefined)[],
): (TValueType[T] | undefined)[] =>
  objects.map((object) => api.typedEmitter$(object).value);

export const useWebSocketCount = (): ReadonlySignal<number | undefined> =>
  api.webSocketCount$();
