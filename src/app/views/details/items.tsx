import './items.css';

import { ValueType } from '@iot/iot-monolith/tree';
import {
  InteractionReference,
  InteractionType,
} from '@iot/iot-monolith/tree-serialization';
import { forwardClick, List, Switch } from '@mrpelz/uikit-ish';
import { ComponentChildren, FunctionComponent } from 'preact';
import { useId } from 'preact/hooks';

import { useTypedCollector, useTypedEmitter } from '../../hooks/use-api.js';
import {
  useAbsoluteTimeLabel,
  useDateFromEpoch,
  useRelativeTimeLabel,
} from '../../hooks/use-time-label.js';
import { Translation } from '../translation.js';

const Label: FunctionComponent<{ i18nKey: string }> = ({ i18nKey }) => (
  <Translation
    capitalize
    i18nKey={i18nKey}
  />
);

// a value with its label
export const DetailItem: FunctionComponent<{
  i18nKey: string;
  subtitle?: ComponentChildren;
}> = ({ children, i18nKey, subtitle }) => (
  <List.Item>
    <List.Content className="detail-item-label">
      <List.Title>
        <Label i18nKey={i18nKey} />
      </List.Title>
      {subtitle ? <List.Subtitle>{subtitle}</List.Subtitle> : null}
    </List.Content>
    <List.Trailing className="detail-item-value">
      <List.Detail className="detail-item-value">{children ?? '—'}</List.Detail>
    </List.Trailing>
  </List.Item>
);

// a point in time: absolute and, below its label, relative to now
export const TimeItem: FunctionComponent<{
  i18nKey: string;
  time?: {
    state: InteractionReference<string, InteractionType.EMIT>;
    valueType: ValueType.NUMBER;
  };
}> = ({ i18nKey, time }) => {
  const date = useDateFromEpoch(useTypedEmitter(time).value);
  const absoluteLabel = useAbsoluteTimeLabel(date);
  const relativeLabel = useRelativeTimeLabel(date);

  return (
    <DetailItem
      i18nKey={i18nKey}
      subtitle={relativeLabel}
    >
      {absoluteLabel}
    </DetailItem>
  );
};

type Trigger = {
  setState: InteractionReference<string, InteractionType.COLLECT>;
  valueType: ValueType.NULL;
};

// a switch for a state which the backend can only flip
export const FlipItem: FunctionComponent<{
  flip: Trigger;
  i18nKey: string;
  isOn?: boolean;
  onFlip?: (isOn: boolean) => void;
}> = ({ flip, i18nKey, isOn, onFlip }) => {
  const id = useId();
  const setFlip = useTypedCollector(flip);

  return (
    <List.Item onClick={forwardClick('[role=switch]')}>
      <List.Content>
        <List.Title id={id}>
          <Label i18nKey={i18nKey} />
        </List.Title>
      </List.Content>
      <List.Trailing>
        <Switch.Root
          aria-labelledby={id}
          checked={isOn ?? false}
          indeterminate={isOn === undefined}
          onCheckedChange={(checked) => {
            setFlip(null);
            onFlip?.(checked);
          }}
        >
          <Switch.Thumb />
        </Switch.Root>
      </List.Trailing>
    </List.Item>
  );
};

// a button triggering an action of the backend
export const TriggerItem: FunctionComponent<{
  detail?: ComponentChildren;
  trigger: Trigger;
}> = ({ children, detail, trigger }) => {
  const setTrigger = useTypedCollector(trigger);

  return (
    <List.Item>
      <List.Content>
        <List.Button onClick={() => setTrigger(null)}>{children}</List.Button>
      </List.Content>
      {detail ? (
        <List.Trailing>
          <List.Detail>{detail}</List.Detail>
        </List.Trailing>
      ) : null}
    </List.Item>
  );
};
