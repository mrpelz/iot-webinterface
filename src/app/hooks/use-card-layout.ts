import { Grid, GridReorderHandle, GridSize } from '@mrpelz/uikit-ish';
import { createContext } from 'preact';
import {
  Dispatch,
  StateUpdater,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'preact/hooks';

import { useLocalStorage } from './use-local-storage.js';
import { RouteContext } from './use-route.js';

/** What keeps a place among the cards empty: one of some size, or whole rows. */
type GapKind = 'break' | 'spacer';

/**
 * What was changed about the cards of a section, by the `$id`s of objects. The
 * gaps between them are part of the order, by an id of their own.
 */
type SectionLayout = {
  hidden?: string[];
  order?: readonly string[];
  /** Of a break, only the rows count. */
  sizes?: Record<string, GridSize | undefined>;
};

type PageLayout = Record<string, SectionLayout | undefined>;

type PageLayoutState = readonly [
  layout: PageLayout | undefined,
  setLayout: Dispatch<StateUpdater<PageLayout | undefined>>,
];

type Editing = {
  /** Whether there is anything to be edited on the page. */
  hasCards: boolean;
  isEditing: boolean;
  setEditing: (isEditing: boolean) => void;
  setHasCards: (hasCards: boolean) => void;
};

/** Without what is not set, `undefined` if that leaves nothing. */
const omitEmpty = <T extends object>(input: T): T | undefined => {
  const entries = Object.entries(input).filter(
    ([, value]) =>
      value !== undefined && !(Array.isArray(value) && value.length === 0),
  );

  return entries.length > 0 ? (Object.fromEntries(entries) as T) : undefined;
};

const createGapId = (kind: GapKind): string =>
  [kind, crypto.randomUUID()].join('.');

/** What kind of gap an id stands for, `undefined` for a card. */
export const getGapKind = (id: string): GapKind | undefined => {
  const [kind] = id.split('.');

  return kind === 'break' || kind === 'spacer' ? kind : undefined;
};

/** For cards which can't be edited. */
export const notEditing: Editing = {
  hasCards: false,
  isEditing: false,
  setEditing: () => undefined,
  setHasCards: () => undefined,
};

/** Whether the cards of a page are being edited. */
export const EditingContext = createContext<Editing>(notEditing);

/** Kept by the screen: what starts and ends it is in the toolbar. */
export const useEditing = (): Editing => {
  const [hasCards, setHasCards] = useState(false);
  const [isEditing, setEditing] = useState(false);

  return useMemo(
    () => ({ hasCards, isEditing, setEditing, setHasCards }),
    [hasCards, isEditing],
  );
};

/** For a grid of cards, to have the button for editing it in the toolbar. */
export const useCardsPresence = (): void => {
  const { setHasCards } = useContext(EditingContext);

  useEffect(() => {
    setHasCards(true);

    return () => setHasCards(false);
  }, [setHasCards]);
};

export const PageLayoutContext = createContext<PageLayoutState>([
  undefined,
  () => undefined,
]);

/** The layout of the page it's used on, kept on this device. */
export const usePageLayout = (): PageLayoutState => {
  const { route } = useContext(RouteContext);

  return useLocalStorage<PageLayout>(`${route}-cards`);
};

export type CardLayout = {
  handle: GridReorderHandle;
  hide: (id: string) => void;
  removeGap: (id: string) => void;
  /** `merged`: the gaps something has grown over, which are gone then. */
  resize: (id: string, size?: GridSize, merged?: readonly string[]) => void;
  sizes: NonNullable<SectionLayout['sizes']>;
};

/** Undefined for a card which is not in a section. */
export const CardLayoutContext = createContext<CardLayout | undefined>(
  undefined,
);

/** Puts the cards of a section in order, those not known yet are the last. */
export const useSectionLayout = (
  section: string,
  ids: readonly string[],
): CardLayout & {
  addGap: (kind: GapKind) => void;
  hidden: string[];
  isChanged: boolean;
  show: (id: string) => void;
  shown: string[];
} => {
  const [pageLayout, setPageLayout] = useContext(PageLayoutContext);

  const layout = pageLayout?.[section];
  const { hidden = [], order = [], sizes = {} } = layout ?? {};

  // only what differs from the default is kept, in the end nothing at all
  const change = (changes: SectionLayout) =>
    setPageLayout((previous) =>
      omitEmpty({
        ...previous,
        [section]: omitEmpty({ ...previous?.[section], ...changes }),
      }),
    );

  const ordered = [...new Set([...order, ...ids])].filter(
    (id) => ids.includes(id) || getGapKind(id),
  );

  // what isn't in the order any longer has no size, either
  const arrange = (
    next: readonly string[],
    nextSizes: NonNullable<SectionLayout['sizes']>,
  ) => {
    const isDefault =
      next.length === ids.length &&
      next.every((id, index) => id === ids[index]);

    change({
      order: isDefault ? undefined : next,
      sizes: omitEmpty(
        Object.fromEntries(
          Object.entries(nextSizes).filter(
            ([id]) => !getGapKind(id) || next.includes(id),
          ),
        ),
      ),
    });
  };

  return {
    addGap: (kind) => arrange([...ordered, createGapId(kind)], sizes),
    handle: Grid.useCreateReorderHandle({
      // dropped at an empty place, a card stays there by the gaps before it
      breaks: true,
      onReorder: (reordering) => {
        const nextSizes = { ...sizes };

        const createGap = (kind: GapKind, size: GridSize) => {
          const id = createGapId(kind);
          nextSizes[id] = size;

          return id;
        };

        const next = Grid.reorder(ordered, reordering, (id) => id, {
          breakOf: (rows) => createGap('break', `1x${rows}`),
          spacerOf: (size) => createGap('spacer', size),
          withRows: (id, rows) => {
            nextSizes[id] = `1x${rows}`;

            return id;
          },
        });

        arrange(next, nextSizes);
      },
      spacers: true,
    }),
    hidden: ordered.filter((id) => hidden.includes(id)),
    hide: (id) => change({ hidden: [...hidden, id] }),
    isChanged: Boolean(layout),
    removeGap: (id) =>
      arrange(
        ordered.filter((other) => other !== id),
        sizes,
      ),
    resize: (id, size, merged = []) =>
      arrange(
        ordered.filter((other) => !merged.includes(other)),
        { ...sizes, [id]: size },
      ),
    show: (id) => change({ hidden: hidden.filter((other) => other !== id) }),
    shown: ordered.filter((id) => !hidden.includes(id)),
    sizes,
  };
};
