import './log.css';

import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useState } from 'preact/hooks';

import {
  useAbsoluteTimeLabel,
  useDateFromEpoch,
} from '../../hooks/use-time-label.js';
import { t } from '../../state/translation.js';
import { streamLog$ } from '../../util/stream-log.js';
import { ButtonItem } from '../items.js';
import { ChoiceItem } from './settings-items.js';

const copyLog = () =>
  navigator.clipboard.writeText(
    streamLog$.value
      .flatMap(({ lines, time }) => [
        `# ${new Date(time).toISOString()}`,
        ...lines,
        '',
      ])
      .join('\n'),
  );

const StartSection: FunctionComponent<{
  lines: readonly string[];
  time: number;
}> = ({ lines, time }) => {
  const label = useAbsoluteTimeLabel(useDateFromEpoch(time));

  return (
    <List.Section>
      <List.Header prominence="nested">
        <List.Title>{t(($) => $.appStart, { time: label ?? '' })}</List.Title>
      </List.Header>
      <List.Group>
        <List.Item>
          <List.Content>
            <List.Subtitle className="log-body">
              {lines.join('\n')}
            </List.Subtitle>
          </List.Content>
        </List.Item>
      </List.Group>
    </List.Section>
  );
};

/** What has happened to the streams, for each start of the app. */
export const StreamDiagnostics: FunctionComponent = () => {
  const [isCopied, setCopied] = useState(false);

  return (
    <List.Root>
      <List.Section>
        <List.Group>
          <ChoiceItem
            choices={['webRTC', 'hls']}
            flag="streamTransport"
          />
          <ButtonItem onClick={() => copyLog().then(() => setCopied(true))}>
            {t(($) => $[isCopied ? 'copied' : 'copyLog'])}
          </ButtonItem>
        </List.Group>
      </List.Section>
      {streamLog$.value.toReversed().map(({ lines, time }) => (
        <StartSection
          key={time}
          lines={lines}
          time={time}
        />
      ))}
    </List.Root>
  );
};
