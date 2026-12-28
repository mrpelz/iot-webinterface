import { useEffect, useState } from 'preact/hooks';

import { fetchFallback } from '../util/fetch.js';
import { flags$ } from '../util/flags.js';
import { baseUrl } from '../util/path.js';

const INTERVAL = 1000;

export type LogEntry = {
  body: string;
  date: { epoch: number };
  head?: string;
  id: string;
  level: number;
};

type Response = [id: string, entry: Omit<LogEntry, 'id'>][];

/**
 * The entries of a log of the backend, the latest first. Asks for new ones
 * every second, unless it's paused: those missed are fetched afterwards.
 */
export const useLog = (path: string, isPaused: boolean): LogEntry[] => {
  const url = new URL(path, flags$.apiBaseUrl.value ?? baseUrl.href).href;
  const [entries, setEntries] = useState<LogEntry[]>([]);

  const latestId = entries.at(0)?.id;

  useEffect(() => () => setEntries([]), [url]);

  useEffect(() => {
    if (isPaused) return undefined;

    let isCurrent = true;
    let timeout: ReturnType<typeof setTimeout>;

    // only what's after the latest entry known
    const nextUrl = new URL(url);
    if (latestId) nextUrl.searchParams.set('cursor', latestId);

    const update = async () => {
      const [response, status] = await fetchFallback(nextUrl.href);
      const newEntries = ((await response?.json()) as Response | undefined)
        ?.map(([id, entry]) => ({ ...entry, id }))
        .toReversed();

      if (!isCurrent) return;

      if (newEntries?.length) {
        setEntries((oldEntries) => [...newEntries, ...oldEntries]);
      } else if (status === 500) {
        // the latest entry isn't known anymore, e.g. after a restart
        setEntries([]);
      }

      timeout = setTimeout(update, INTERVAL);
    };

    timeout = setTimeout(update, latestId ? INTERVAL : 0);

    return () => {
      isCurrent = false;
      clearTimeout(timeout);
    };
  }, [isPaused, latestId, url]);

  return entries;
};
