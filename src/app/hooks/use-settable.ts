import { TValueType, ValueType } from '@iot/iot-monolith/tree';
import {
  InteractionReference,
  InteractionType,
} from '@iot/iot-monolith/tree-serialization';

import { useTypedCollectorEmitter, useTypedEmitter } from './use-api.js';

/**
 * What is set in the backend at once, but only is so when the device has told:
 * `setValue` and `value`. Until then, or as long as it doesn't answer, both
 * differ and it `isPending`.
 */
export const useSettable = <T extends ValueType>(object?: {
  setState: InteractionReference<string, InteractionType.COLLECT>;
  state: InteractionReference<string, InteractionType.EMIT>;
  valueType: T;
}): {
  isPending: boolean;
  setValue: TValueType[T] | undefined;
  value: TValueType[T] | undefined;
} => {
  const { value } = useTypedEmitter(object);
  const { value: setValue = value } = useTypedCollectorEmitter(object);

  return { isPending: value !== setValue, setValue, value };
};
