import './items.css';

import { sfChevronUpChevronDown } from '@bradleyhodges/sfsymbols/sfChevronUpChevronDown';
import { ValueType } from '@iot/iot-monolith/tree';
import {
  InteractionReference,
  InteractionType,
} from '@iot/iot-monolith/tree-serialization';
import {
  Button,
  forwardClick,
  List,
  Menu,
  Stack,
  Stepper,
  Switch,
  Symbol,
  TextField,
  useSizeClass,
} from '@mrpelz/uikit-ish';
import {
  ComponentChildren,
  FunctionComponent,
  InputHTMLAttributes,
} from 'preact';
import { useId } from 'preact/hooks';

import { useTypedCollector, useTypedEmitter } from '../hooks/use-api.js';
import { useCloseLayer } from '../hooks/use-close-layer.js';
import { useDraft } from '../hooks/use-draft.js';
import {
  useAbsoluteTimeLabel,
  useDateFromEpoch,
  useRelativeTimeLabel,
} from '../hooks/use-time-label.js';
import { TextKey } from '../i18n/main.js';
import { pushRoute } from '../state/stacks.js';
import { getDescription, getName, t } from '../state/translation.js';
import { Key } from './key.js';

/** What a setting is good for, if there is a text for it. */
const Description: FunctionComponent<{ i18nKey: TextKey }> = ({ i18nKey }) => {
  const description = getDescription(i18nKey);

  return description ? (
    <List.Subtitle className="item-description">{description}</List.Subtitle>
  ) : null;
};

// a value with its label
export const DetailItem: FunctionComponent<
  { subtitle?: ComponentChildren } & (
    { i18nKey: TextKey } | { technicalKey: string }
  )
> = ({ children, subtitle, ...label }) => (
  <List.Item>
    <List.Content className="detail-item-label">
      <List.Title>
        {'technicalKey' in label ? (
          <Key>{label.technicalKey}</Key>
        ) : (
          t(($) => $[label.i18nKey])
        )}
      </List.Title>
      {subtitle ? <List.Subtitle>{subtitle}</List.Subtitle> : null}
      {'i18nKey' in label ? <Description i18nKey={label.i18nKey} /> : null}
    </List.Content>
    <List.Trailing className="detail-item-value">
      <List.Detail className="detail-item-value">{children ?? '—'}</List.Detail>
    </List.Trailing>
  </List.Item>
);

/** Whether something is as it should be, only shown once it's known. */
export const CheckItem: FunctionComponent<{
  i18nKey: TextKey;
  states: readonly [ifTrue: TextKey, ifFalse: TextKey];
  value: boolean | null | undefined;
}> = ({ i18nKey, states, value }) =>
  value === undefined || value === null ? null : (
    <DetailItem i18nKey={i18nKey}>
      {t(($) => $[states[value ? 0 : 1]])}
    </DetailItem>
  );

// a point in time: absolute and, below its label, relative to now
export const TimeItem: FunctionComponent<{
  i18nKey: TextKey;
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

/** Leads to another page, on top of the one it's on. */
export const LinkItem: FunctionComponent<{
  detail?: ComponentChildren;
  i18nKey: TextKey;
  route: string;
}> = ({ detail, i18nKey, route }) => {
  const close = useCloseLayer();

  return (
    <List.Item>
      <List.Content className="detail-item-label">
        <List.Title
          render={
            <button
              type="button"
              onClick={() => {
                close();
                pushRoute(route);
              }}
            />
          }
        >
          {t(($) => $[i18nKey])}
        </List.Title>
      </List.Content>
      <List.Trailing className="link-item-detail">
        {detail ? (
          <List.Detail className="link-item-detail">{detail}</List.Detail>
        ) : null}
        <List.DrillIn />
      </List.Trailing>
    </List.Item>
  );
};

type Trigger = {
  setState: InteractionReference<string, InteractionType.COLLECT>;
  valueType: ValueType.NULL;
};

export const SwitchItem: FunctionComponent<{
  i18nKey: TextKey;
  isOn?: boolean;
  /** It isn't yet what it is set to. */
  isPending?: boolean;
  onChange: (isOn: boolean) => void;
}> = ({ i18nKey, isOn, isPending = false, onChange }) => {
  const id = useId();

  return (
    <List.Item onClick={forwardClick('[role=switch]')}>
      <List.Content>
        <List.Title id={id}>{t(($) => $[i18nKey])}</List.Title>
        <Description i18nKey={i18nKey} />
      </List.Content>
      <List.Trailing>
        <Switch.Root
          aria-labelledby={id}
          checked={isOn ?? false}
          indeterminate={isPending || isOn === undefined}
          onCheckedChange={onChange}
        >
          <Switch.Thumb />
        </Switch.Root>
      </List.Trailing>
    </List.Item>
  );
};

// a switch for a state which the backend can only flip
export const FlipItem: FunctionComponent<{
  flip: Trigger;
  i18nKey: TextKey;
  isOn?: boolean;
  isPending?: boolean;
  onFlip?: (isOn: boolean) => void;
}> = ({ flip, i18nKey, isOn, isPending, onFlip }) => {
  const setFlip = useTypedCollector(flip);

  return (
    <SwitchItem
      i18nKey={i18nKey}
      isOn={isOn}
      isPending={isPending}
      onChange={(isOn_) => {
        setFlip(null);
        onFlip?.(isOn_);
      }}
    />
  );
};

export const Option: FunctionComponent<{ raw?: boolean; value: string }> = ({
  children,
  value,
  raw = false,
}) => (
  <Menu.RadioItem
    closeOnClick
    value={value}
  >
    <Menu.RadioItemIndicator />
    <Menu.Label>{children ?? (raw ? value : getName(value))}</Menu.Label>
  </Menu.RadioItem>
);

// one of several values, `children` are the `Option`s, `label` is what the chosen
// one is called there
export const SelectItem: FunctionComponent<{
  disabled?: boolean;
  i18nKey: TextKey;
  label?: string;
  onChange: (value: string) => void;
  raw?: boolean;
  value?: string;
}> = ({
  children,
  disabled = false,
  i18nKey,
  raw = false,
  value,
  label = value && (raw ? value : getName(value)),
  onChange,
}) => {
  const id = useId();
  const size = useSizeClass();

  return (
    <List.Item onClick={forwardClick('[aria-haspopup=menu]')}>
      <List.Content>
        <List.Title id={id}>{t(($) => $[i18nKey])}</List.Title>
        <Description i18nKey={i18nKey} />
      </List.Content>
      <List.Trailing>
        <Menu.Root size={size}>
          <Menu.Trigger
            aria-describedby={id}
            disabled={disabled}
            render={<Button.Root variant="borderless" />}
          >
            {label}
            <Button.Icon>
              <Symbol icon={sfChevronUpChevronDown} />
            </Button.Icon>
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner align="end">
              <Menu.Popup>
                <Menu.RadioGroup
                  value={value}
                  onValueChange={onChange}
                >
                  {children}
                </Menu.RadioGroup>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      </List.Trailing>
    </List.Item>
  );
};

// a value to be typed, `onChange` is called when leaving the field, not for
// each character
export const TextItem: FunctionComponent<
  Pick<InputHTMLAttributes, 'inputMode' | 'placeholder' | 'type'> & {
    i18nKey: TextKey;
    onChange: (value: string) => void;
    unit?: string;
    value: number | string | null;
  }
> = ({ i18nKey, onChange, unit, value, ...inputProps }) => (
  <TextField.Root render={<List.Item />}>
    <List.Content>
      <TextField.Label>{t(($) => $[i18nKey])}</TextField.Label>
      <Description i18nKey={i18nKey} />
    </List.Content>
    <List.Trailing>
      <TextField.Control
        {...inputProps}
        key={value}
        defaultValue={value ?? ''}
        onBlur={({ currentTarget }) => onChange(currentTarget.value.trim())}
      />
      {unit ? <List.Detail>{unit}</List.Detail> : null}
    </List.Trailing>
  </TextField.Root>
);

/** A number to be set step by step, held to go on. */
export const StepperItem: FunctionComponent<{
  i18nKey: TextKey;
  onChange: (value: number) => void;
  step?: number;
  unit?: string;
  value?: number | null;
}> = ({ i18nKey, onChange, step = 1, unit, value }) => {
  const id = useId();
  const [draft, setDraft] = useDraft(value ?? undefined, (next) => {
    if (next !== undefined) onChange(next);
  });

  return (
    <List.Item>
      <List.Content>
        <List.Title id={id}>{t(($) => $[i18nKey])}</List.Title>
        <Description i18nKey={i18nKey} />
      </List.Content>
      <List.Trailing>
        <Stack
          align="center"
          axis="horizontal"
          spacing="small"
        >
          <List.Detail className="stepper-value">
            {draft === undefined ? '—' : [draft, unit ?? []].flat().join(' ')}
          </List.Detail>
          <Stepper.Root
            min={0}
            step={step}
            value={draft ?? 0}
            onValueChange={(next) => {
              if (next !== null) setDraft(next);
            }}
          >
            <Stepper.Group>
              <Stepper.Decrement aria-label={t(($) => $.less)} />
              <Stepper.Input aria-labelledby={id} />
              <Stepper.Increment aria-label={t(($) => $.more)} />
            </Stepper.Group>
          </Stepper.Root>
        </Stack>
      </List.Trailing>
    </List.Item>
  );
};

export const ButtonItem: FunctionComponent<{
  destructive?: boolean;
  disabled?: boolean;
  onClick: () => void;
}> = ({ children, destructive = false, disabled = false, onClick }) => (
  <List.Item>
    <List.Content>
      <List.Button
        destructive={destructive}
        disabled={disabled}
        onClick={onClick}
      >
        {children}
      </List.Button>
    </List.Content>
  </List.Item>
);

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
