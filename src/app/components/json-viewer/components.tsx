import './components.css';

import { ClipboardEventHandler, FunctionComponent } from 'preact';
import { useEffect, useRef } from 'preact/hooks';

export type TypeString =
  | 'boolean'
  | 'index'
  | 'key'
  | 'null'
  | 'number'
  | 'string'
  | 'undefined'
  | 'unknown';

const getTypeColor = (type: TypeString) => `var(--json-viewer-${type})`;

export const Wrapper: FunctionComponent = ({ children }) => (
  <div className="json-viewer">{children}</div>
);

export const Property: FunctionComponent<{ isMarked: boolean }> = ({
  children,
  isMarked,
}) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isMarked) return;

    ref.current?.scrollIntoView({ block: 'start', inline: 'nearest' });
  }, [isMarked]);

  return (
    <div
      ref={ref}
      className="json-viewer-property"
      data-marked={isMarked ? '' : undefined}
    >
      {children}
    </div>
  );
};

export const Key: FunctionComponent<{
  isIndex?: boolean;
  onCopy?: ClipboardEventHandler<HTMLSpanElement>;
  title?: string;
}> = ({ children, isIndex = false, onCopy, title }) => (
  <span
    style={{ color: getTypeColor(isIndex ? 'index' : 'key') }}
    title={title}
    onCopy={onCopy}
  >
    {children}
  </span>
);

export const Annotation: FunctionComponent<{ content: string }> = ({
  content,
}) => (
  <span
    className="json-viewer-annotation"
    data-content={content}
  />
);

export const Background: FunctionComponent<{ type: TypeString }> = ({
  children,
  type,
}) => (
  <span
    style={{
      backgroundColor: `color-mix(in srgb, ${getTypeColor(type)} 20%, transparent)`,
    }}
  >
    {children}
  </span>
);

export const TypeAnnotation: FunctionComponent<{ content: string }> = ({
  content,
}) => (
  <span
    className="json-viewer-annotation"
    data-content={content}
    data-variant="type"
  />
);

export const PrimitiveValue: FunctionComponent<{ type: TypeString }> = ({
  children,
  type,
}) => <span style={{ color: getTypeColor(type) }}>{children}</span>;

const TREELINE_COLORS = ['red', 'orange', 'green', 'blue', 'purple'];

export const Treeline: FunctionComponent<{
  content?: string;
  indent: number;
}> = ({ content = '', indent }) => (
  <span
    className="json-viewer-treeline"
    data-content={content}
    style={{
      color: `var(--color-ui-system-${TREELINE_COLORS[indent % TREELINE_COLORS.length]})`,
    }}
  />
);
