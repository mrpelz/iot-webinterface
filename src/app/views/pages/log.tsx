import './log.css';

import { List, Menu, useScrollDirection } from '@mrpelz/uikit-ish';
import { Fragment, FunctionComponent } from 'preact';
import { useMemo, useState } from 'preact/hooks';

import { useLocalStorage } from '../../hooks/use-local-storage.js';
import { LogEntry, useLog } from '../../hooks/use-log.js';
import { useIsShown } from '../../hooks/use-route.js';
import {
  useAbsoluteTimeLabel,
  useDateFromEpoch,
} from '../../hooks/use-time-label.js';
import { api } from '../../main.js';
import { getHierarchyRoute } from '../../state/navigation.js';
import { pushRoute } from '../../state/stacks.js';
import { getName, t } from '../../state/translation.js';
import { ButtonItem, Option, SelectItem } from '../items.js';

const ALL_SOURCES = 'allSources';

const PAGE_SIZE = 100;

// syslog severities, by `level`
const LEVELS = [
  'EMERGENCY',
  'ALERT',
  'CRITICAL',
  'ERROR',
  'WARNING',
  'NOTICE',
  'INFO',
  'DEBUG',
] as const;

const LEVEL_WARNING = LEVELS.indexOf('WARNING');

// places in the hierarchy, e.g. `wurstHome.sonninstraße16.firstFloor.kitchen`
const PATH = /(?<path>(?:[a-zß][\da-zß]*\.)+[a-zß][\da-zß]*)/iu;

// `head` is the place in the hierarchy an entry is about, or any other name
const getSource = ({ head }: LogEntry, raw: boolean) => {
  if (!head) return '<empty>';
  if (raw) return head;

  return head?.split('.').at(-1);
};

// leads to a place in the hierarchy, its path relative to that of the entry
const Path: FunctionComponent<{ head?: string; path: string }> = ({
  head,
  path,
}) => {
  const label =
    head && path.startsWith(`${head}.`) ? path.slice(head.length + 1) : path;

  const keys = path.split('.');
  if (!api.getObject(keys)) return <>{label}</>;

  return (
    <a
      className="log-path"
      onClick={() => pushRoute(getHierarchyRoute(keys))}
    >
      {label}
    </a>
  );
};

const EntryItem: FunctionComponent<{
  entry: LogEntry;
  rawSource: boolean;
}> = ({ entry, rawSource }) => {
  const { body, date, head, level } = entry;

  const source = getSource(entry, rawSource);
  const time = useAbsoluteTimeLabel(useDateFromEpoch(date.epoch));

  return (
    <List.Item>
      <List.Content>
        <List.Subtitle>
          {time}
          {source ? (
            <>
              {' · '}
              {rawSource ? source : getName(source)}
            </>
          ) : null}
          {level <= LEVEL_WARNING ? (
            <>
              {' · '}
              <span
                className="log-level"
                data-severity={level === LEVEL_WARNING ? 'warning' : 'error'}
              >
                {LEVELS[level]}
              </span>
            </>
          ) : null}
        </List.Subtitle>
        <List.Title className="log-body">
          {/* what `PATH` captures is at the odd places */}
          {body.split(PATH).map((part, index) =>
            index % 2 ? (
              <Path
                key={index}
                head={head}
                path={part}
              />
            ) : (
              part
            ),
          )}
        </List.Title>
      </List.Content>
    </List.Item>
  );
};

// how often an entry was repeated, and all those entries once it's opened
const RepeatedItems: FunctionComponent<{
  entries: LogEntry[];
  rawSource: boolean;
}> = ({ entries, rawSource }) => {
  const [isOpen, setOpen] = useState(false);
  const first = useAbsoluteTimeLabel(
    useDateFromEpoch(entries.at(-1)?.date.epoch),
  );

  return (
    <List.CollapsibleRoot
      open={isOpen}
      onOpenChange={setOpen}
    >
      <List.Item>
        <List.Content>
          <List.Title render={<List.CollapsibleTrigger />}>
            {t(($) => $.repeated, { count: entries.length })}
          </List.Title>
        </List.Content>
        <List.Trailing>
          {first ? (
            <List.Detail>{t(($) => $.sinceTime, { time: first })}</List.Detail>
          ) : null}
          <List.Disclosure />
        </List.Trailing>
      </List.Item>
      <List.CollapsiblePanel>
        {/* there can be thousands */}
        {isOpen
          ? entries.map((entry) => (
              <EntryItem
                key={entry.id}
                entry={entry}
                rawSource={rawSource}
              />
            ))
          : null}
      </List.CollapsiblePanel>
    </List.CollapsibleRoot>
  );
};

const isRepeated = (a: LogEntry, b: LogEntry) =>
  a.body === b.body && a.head === b.head && a.level === b.level;

type Section = {
  /** Entries in a row which are the same, usually it's just one. */
  repetitions: LogEntry[][];
  /** When a separator was inserted above it. */
  until?: number;
};

const EntriesSection: FunctionComponent<{
  rawSource: boolean;
  section: Section;
}> = ({ section: { repetitions, until }, rawSource }) => {
  const time = useAbsoluteTimeLabel(useDateFromEpoch(until));

  return (
    <List.Section>
      {time ? (
        <List.Header prominence="nested">
          <List.Title>{t(($) => $.entriesUntil, { time })}</List.Title>
        </List.Header>
      ) : null}
      {repetitions.length > 0 ? (
        <List.Group>
          {repetitions.map(([latest, ...others]) =>
            latest ? (
              // new ones are added in front, so the last one stays the same
              <Fragment key={(others.at(-1) ?? latest).id}>
                <EntryItem
                  entry={latest}
                  rawSource={rawSource}
                />
                {others.length > 0 ? (
                  <RepeatedItems
                    entries={others}
                    rawSource={rawSource}
                  />
                ) : null}
              </Fragment>
            ) : null,
          )}
        </List.Group>
      ) : null}
    </List.Section>
  );
};

/** A log of the backend, the latest entries first. */
export const Log: FunctionComponent<{
  path: string;
  rawSource?: boolean;
  source?: string;
}> = ({ path, source: givenSource, rawSource = false }) => {
  // while reading older entries, no new ones are added: they'd move the page
  const { atTop } = useScrollDirection();
  const entries = useLog(path, !useIsShown() || !atTop);

  // what is chosen is remembered, unless a source was asked for
  const [storedSource, storeSource] = useLocalStorage<string>(`${path}-source`);
  const [chosenSource, chooseSource] = useState(givenSource);
  const source = chosenSource ?? storedSource ?? ALL_SOURCES;
  const setSource = givenSource ? chooseSource : storeSource;
  const sources = useMemo(
    () =>
      Array.from(new Set(entries.map((entry) => getSource(entry, rawSource))))
        .filter((name) => name !== undefined)
        .toSorted(),
    [entries, rawSource],
  );

  // when a separator was inserted, by the latest entry at that time
  const [separators, setSeparators] = useState<Record<string, number>>({});
  const latestId = entries.at(0)?.id;

  // there can be thousands of entries, so only show as many as asked for
  const [limit, setLimit] = useState(PAGE_SIZE);

  const [sections, hasMore] = useMemo(() => {
    const result: Section[] = [{ repetitions: [] }];
    let count = 0;

    for (const entry of entries) {
      const until = separators[entry.id];
      if (until) result.push({ repetitions: [], until });

      if (source !== ALL_SOURCES && getSource(entry, rawSource) !== source) {
        continue;
      }

      const repetitions = result.at(-1)?.repetitions;
      const repetition = repetitions?.at(-1);

      if (repetition?.[0] && isRepeated(repetition[0], entry)) {
        repetition.push(entry);
        continue;
      }

      if (count === limit) return [result, true];

      repetitions?.push([entry]);
      count += 1;
    }

    return [result, false];
  }, [entries, limit, rawSource, separators, source]);

  return (
    <List.Root>
      <List.Section>
        <List.Group>
          <SelectItem
            i18nKey="source"
            raw={rawSource}
            value={source}
            onChange={setSource}
          >
            <Option value={ALL_SOURCES} />
            <Menu.Separator />
            {sources.map((name) => (
              <Option
                key={name}
                raw={rawSource}
                value={name}
              />
            ))}
          </SelectItem>
          <ButtonItem
            disabled={!latestId || latestId in separators}
            onClick={() => {
              if (!latestId) return;
              setSeparators((old) => ({ ...old, [latestId]: Date.now() }));
            }}
          >
            {t(($) => $.insertSeparator)}
          </ButtonItem>
        </List.Group>
      </List.Section>
      {sections.map((section) => (
        <EntriesSection
          key={section.until}
          rawSource={rawSource}
          section={section}
        />
      ))}
      {hasMore ? (
        <List.Section>
          <List.Group>
            <ButtonItem onClick={() => setLimit((old) => old + PAGE_SIZE)}>
              {t(($) => $.moreEntries)}
            </ButtonItem>
          </List.Group>
        </List.Section>
      ) : null}
    </List.Root>
  );
};
