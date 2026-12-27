import './details.css';

import {
  ComponentChild,
  createContext,
  EventHandler,
  FunctionComponent,
  MouseEventHandler,
  TargetedEvent,
} from 'preact';
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/hooks';

import { useRerender } from '../../hooks/use-rerender.js';

type TDetailsContext =
  | {
      childCollapseExpandTrigger: () => void;
      collapseAll?: symbol;
      expandAll?: symbol;
      isOpen?: boolean;
    }
  | undefined;
const DetailsContext = createContext<TDetailsContext>(undefined);

export const useIsOpen = (): boolean | undefined =>
  useContext(DetailsContext)?.isOpen;

export const Inset: FunctionComponent = ({ children }) => (
  <div className="details-inset">{children}</div>
);

export const Details: FunctionComponent<{
  handleToggle?: (isOpen: boolean) => void;
  open?: boolean;
  showCollapseExpandAllIcon?: boolean;
  summary?: ComponentChild;
  summaryExpanded?: ComponentChild;
}> = ({
  children,
  handleToggle,
  open: initiallyOpen = false,
  showCollapseExpandAllIcon = true,
  summary,
  summaryExpanded,
}) => {
  const parentContext = useContext(DetailsContext);

  const parentChildCollapseExpandTrigger =
    parentContext?.childCollapseExpandTrigger;
  const [childCollapseExpand, childCollapseExpandTrigger] = useRerender(
    'childCollapseExpandTrigger',
  );

  const parentCollapseAll = parentContext?.collapseAll;
  const [collapseAll, triggerCollapseAll] = useRerender('collapseAll');

  const parentExpandAll = parentContext?.expandAll;
  const [expandAll, triggerExpandAll] = useRerender('expandAll');

  const isParentOpen = parentContext?.isOpen;
  const [isOpen, setOpen] = useState<boolean | undefined>(
    initiallyOpen && (isParentOpen ?? true),
  );

  useEffect(() => setOpen(initiallyOpen), [initiallyOpen]);

  const [isCollapsible, setCollapsible] = useState(false);
  const [isExpandable, setExpandable] = useState(false);

  const onToggle = useCallback<
    EventHandler<TargetedEvent<HTMLDetailsElement, ToggleEvent>>
  >(({ newState }) => {
    if (newState === 'open') setOpen(true);
    if (newState === 'closed') setOpen(false);
  }, []);

  const onExpandAllClick = useCallback<MouseEventHandler<HTMLElement>>(
    (event) => {
      event.preventDefault();
      event.stopPropagation();

      triggerExpandAll();
    },
    [triggerExpandAll],
  );

  const onCollapseAllClick = useCallback<MouseEventHandler<HTMLElement>>(
    (event) => {
      event.preventDefault();
      event.stopPropagation();

      triggerCollapseAll();
    },
    [triggerCollapseAll],
  );

  useEffect(() => {
    if (isParentOpen === false) setOpen(false);
    return () => setOpen(undefined);
  }, [isParentOpen]);

  useEffect(() => {
    if (!parentExpandAll) return;
    setOpen(true);
  }, [parentExpandAll]);

  useEffect(() => {
    if (!parentCollapseAll) return;
    setOpen(false);
  }, [parentCollapseAll]);

  useEffect(() => {
    parentChildCollapseExpandTrigger?.();
  }, [isOpen, parentChildCollapseExpandTrigger]);

  useEffect(() => {
    if (isOpen === undefined) return;

    handleToggle?.(isOpen);
  }, [handleToggle, isOpen]);

  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const { current: element } = ref;
    if (!element) return;

    const directChildren = Array.from(
      element.querySelectorAll('details'),
    ).filter((child) =>
      child.parentElement?.closest('details')?.isSameNode(element),
    );

    const directChildrenOpen = directChildren.filter((child) =>
      child.matches('[open]'),
    );

    setCollapsible(directChildren.length > 1 && directChildrenOpen.length > 0);
    setExpandable(
      directChildren.length > 1 &&
        directChildren.length > directChildrenOpen.length,
    );
  }, [childCollapseExpand, isOpen]);

  useEffect(() => () => setOpen(false), []);

  return (
    <DetailsContext.Provider
      value={useMemo(
        () => ({
          childCollapseExpandTrigger,
          collapseAll,
          expandAll,
          isOpen,
        }),
        [childCollapseExpandTrigger, collapseAll, expandAll, isOpen],
      )}
    >
      <details
        ref={ref}
        className="details"
        open={isOpen}
        title={isOpen ? undefined : 'expand'}
        onToggle={onToggle}
      >
        <summary className="details-summary">
          <span className="details-collapsed">{summary}</span>
          <span className="details-expanded">{summaryExpanded}</span>
        </summary>
        {showCollapseExpandAllIcon && isCollapsible ? (
          <div
            className="details-all"
            title="collapse all"
            onClick={onCollapseAllClick}
          >
            −
          </div>
        ) : null}
        {showCollapseExpandAllIcon && isExpandable ? (
          <div
            className="details-all"
            title="expand all"
            onClick={onExpandAllClick}
          >
            +
          </div>
        ) : null}
        {children}
      </details>
    </DetailsContext.Provider>
  );
};
