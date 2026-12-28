import './readable.css';

import { contentToneProps, useBackdropTone } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useRef } from 'preact/hooks';

/**
 * Text placed directly on a page's picture: what's behind it is sampled, again
 * as it scrolls, and the text shown in the color scheme readable on that.
 *
 * `<List.Title><Readable>…</Readable></List.Title>`
 */
export const Readable: FunctionComponent = ({ children }) => {
  const ref = useRef<HTMLSpanElement>(null);

  return (
    <span
      ref={ref}
      className="readable"
      {...contentToneProps(useBackdropTone(ref))}
    >
      {children}
    </span>
  );
};
