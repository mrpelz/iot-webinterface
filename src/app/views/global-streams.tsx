import { Layout, PageControl, Pager } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useState } from 'preact/hooks';

import { t } from '../state/translation.js';
import { getStreamName, getStreamSources, StreamSource } from '../streams.js';
import { flags$ } from '../util/flags.js';
import { AnyStream } from './any-stream.js';
import { Readable } from './readable.js';

/** One stream at a time, swiped to the next one. Only that one is running. */
const Carousel: FunctionComponent<{ sources: readonly StreamSource[] }> = ({
  sources,
}) => {
  const [chosenPage, setPage] = useState(0);
  // there may be fewer of them by now
  const page = Math.min(chosenPage, sources.length - 1);

  return (
    <>
      <Pager.Root
        bleed
        aria-label={t(($) => $.streams)}
        value={page}
        onValueChange={setPage}
      >
        {sources.map((source) => (
          <Pager.Page
            key={source.id}
            aria-label={getStreamName(source)}
            // next to the sidebar, while swiped also below it
            render={<Layout.Inset />}
          >
            <AnyStream source={source} />
          </Pager.Page>
        ))}
      </Pager.Root>
      <div className="stream-carousel-dots">
        <Readable>
          <PageControl
            aria-label={t(($) => $.streams)}
            count={sources.length}
            value={page}
            variant="plain"
            onValueChange={setPage}
          />
        </Readable>
      </div>
    </>
  );
};

/** The streams chosen in the settings. A single one needs no carousel. */
export const GlobalStreams: FunctionComponent = () => {
  const sources = getStreamSources(flags$.globalStreams.value ?? []);
  const [first] = sources;
  if (!first) return null;

  return (
    <div className="stream-carousel">
      {sources.length > 1 ? (
        <Carousel sources={sources} />
      ) : (
        <AnyStream source={first} />
      )}
    </div>
  );
};
