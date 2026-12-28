import { useEffect, useMemo, useState } from 'preact/hooks';

import { fetchFallback } from '../util/fetch.js';

const REFRESH_TIME = 2000;

/** A picture as a URL to be shown, loaded again and again if it's refreshed. */
export const useStill = (
  url: string | undefined,
  isRefreshed: boolean,
): string | undefined => {
  const [picture, setPicture] = useState<Blob>();

  useEffect(() => {
    if (!url) return undefined;

    let isCurrent = true;

    const load = async () => {
      const [response] = await fetchFallback(url);
      const blob = await response?.blob();

      if (blob && isCurrent) setPicture(blob);
    };

    load();
    const interval = isRefreshed ? setInterval(load, REFRESH_TIME) : undefined;

    return () => {
      isCurrent = false;
      clearInterval(interval);
    };
  }, [isRefreshed, url]);

  const pictureUrl = useMemo(
    () => picture && URL.createObjectURL(picture),
    [picture],
  );

  useEffect(
    () => () => {
      if (pictureUrl) URL.revokeObjectURL(pictureUrl);
    },
    [pictureUrl],
  );

  return pictureUrl;
};
