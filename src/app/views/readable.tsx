import './readable.css';

import { contentToneProps, useBackdropTone } from '@mrpelz/uikit-ish';
import { cloneElement, FunctionComponent, VNode } from 'preact';
import { useRef } from 'preact/hooks';

/**
 * Text placed directly on a page's picture: what's behind it is sampled, again
 * as it scrolls, and the text shown in the color scheme readable on that. The
 * parts of uikit-ish have a color of their own, which only needs the scheme:
 *
 * `<Readable render={<List.Title />}>…</Readable>`
 */
export const Readable: FunctionComponent<{ render?: VNode }> = ({
  children,
  render = <span className="readable" />,
}) => {
  const ref = useRef<HTMLSpanElement>(null);

  return cloneElement(
    render,
    contentToneProps(useBackdropTone(ref)),
    <span ref={ref}>{children}</span>,
  );
};
