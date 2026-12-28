import { RefObject } from 'preact';
import { useEffect, useState } from 'preact/hooks';

/** Whether at least half of an element can be seen, not scrolled out of view. */
export const useInView = (ref: RefObject<Element | null>): boolean => {
  const [isInView, setInView] = useState(false);

  useEffect(() => {
    const { current: element } = ref;
    if (!element) return undefined;

    const observer = new IntersectionObserver(
      (entries) => setInView(entries.at(-1)?.isIntersecting ?? false),
      { threshold: 0.5 },
    );
    observer.observe(element);

    return () => observer.disconnect();
  }, [ref]);

  return isInView;
};
