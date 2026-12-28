import './floor-plan.css';

import { List } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';

import { getId, serialized } from '../../api.js';
import { cameras, getFloorPlan, TRACKER_URL } from '../../cameras.js';
import { useTypedEmitter } from '../../hooks/use-api.js';
import { useIsShown } from '../../hooks/use-route.js';
import { api } from '../../main.js';
import { TTracker } from '../../objects.js';
import {
  building$,
  getHierarchyRoute,
  isPage,
} from '../../state/navigation.js';
import { isScreensaverActive$ } from '../../state/screensaver.js';
import { pushRoute } from '../../state/stacks.js';
import { theme$ } from '../../state/theme.js';
import { getName, t } from '../../state/translation.js';
import { TrackerStream } from '../camera-streams.js';
import { Cards, CardSection } from '../cards/main.js';
import { DetailItem, LinkItem } from '../items.js';
import { OtherPersonStreams, PersonStream } from '../person-streams.js';
import { Streams } from '../stream.js';

/** What the plan tells, see “Embedding” in the README of the tracker. */
type PlanMessage =
  | { height: number; type: 'fpt:size' }
  | { item: string; name?: string; room?: string; type: 'fpt:click' };

/** The live plan of the tracker, a press on a room opens its page. */
const Plan: FunctionComponent = () => {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState<number>();

  const theme = theme$.value;
  // it's told about a change, without being loaded again
  const [initialTheme] = useState(theme);

  // it's always connected, so it's only there while it can be seen
  const isShown = useIsShown() && !isScreensaverActive$.value;

  useEffect(() => {
    ref.current?.contentWindow?.postMessage(
      { theme, type: 'fpt:theme' },
      TRACKER_URL,
    );
  }, [theme]);

  useEffect(() => {
    const abort = new AbortController();

    window.addEventListener(
      'message',
      ({ data, origin, source }: MessageEvent<PlanMessage>) => {
        if (origin !== TRACKER_URL) return;
        if (source !== ref.current?.contentWindow) return;

        // empty until it's loaded
        if (data.type === 'fpt:size' && data.height > 0) setHeight(data.height);

        if (data.type === 'fpt:click') {
          // of a room, or of an area in one
          const room = data.item === 'room' ? data.name : data.room;
          if (room && isPage(room)) pushRoute(room);
        }
      },
      { signal: abort.signal },
    );

    return () => abort.abort();
  }, []);

  return (
    <div
      className="floor-plan"
      style={{ height }}
    >
      {isShown ? (
        <iframe
          ref={ref}
          className="floor-plan-frame"
          src={getFloorPlan('1st-floor', initialTheme)}
          title={t(($) => $.floorPlan)}
        />
      ) : null}
    </div>
  );
};

const Tracker: FunctionComponent<{ tracker: TTracker }> = ({ tracker }) => {
  const { home, people } = tracker;
  const { value: isConnected } = useTypedEmitter(serialized(tracker.connected));

  return (
    <>
      <Cards>
        <CardSection
          objects={[home, people.mrpelz, people.tsia, tracker.cameras]}
        />
      </Cards>
      <Streams
        isPortrait
        i18nKey="people"
      >
        <PersonStream person={people.mrpelz} />
        <PersonStream person={people.tsia} />
        <OtherPersonStreams />
      </Streams>
      <Streams i18nKey="cameras">
        {cameras.map((camera) => (
          <TrackerStream
            key={camera.name}
            camera={camera}
          />
        ))}
      </Streams>
      <List.Root>
        <List.Section>
          <List.Group>
            <DetailItem i18nKey="connection">
              {typeof isConnected === 'boolean'
                ? getName(isConnected ? 'online' : 'offline')
                : undefined}
            </DetailItem>
            <LinkItem
              i18nKey="showInHierarchy"
              route={getHierarchyRoute(api.findPath(getId(tracker)))}
            />
          </List.Group>
        </List.Section>
      </List.Root>
    </>
  );
};

/** All there is of the tracker: its plan, who and what it sees. */
export const FloorPlan: FunctionComponent = () => {
  const { floorplanTracker: tracker } = building$.value ?? {};

  return (
    <>
      <Plan />
      {tracker ? <Tracker tracker={tracker} /> : null}
    </>
  );
};
