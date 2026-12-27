import { RefObject } from 'preact';
import { useLayoutEffect, useState } from 'preact/hooks';

/** The width of an element, kept up to date. */
export const useWidth = (ref: RefObject<Element | null>): number => {
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const { current: element } = ref;
    if (!element) return undefined;

    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry?.contentRect.width ?? 0),
    );
    observer.observe(element);

    return () => observer.disconnect();
  }, [ref]);

  return width;
};
