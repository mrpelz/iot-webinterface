import { sfArrowCounterclockwise } from '@bradleyhodges/sfsymbols/sfArrowCounterclockwise';
import { sfCheckmark } from '@bradleyhodges/sfsymbols/sfCheckmark';
import { sfPencil } from '@bradleyhodges/sfsymbols/sfPencil';
import { ActionSheet, Button, Symbol, Toolbar } from '@mrpelz/uikit-ish';
import { FunctionComponent } from 'preact';
import { useContext } from 'preact/hooks';

import {
  EditingContext,
  PageLayoutContext,
} from '../../hooks/use-card-layout.js';
import { t } from '../../state/translation.js';

/** Asks before the order, sizes and hidden cards of a page are given up. */
const ResetButton: FunctionComponent<{ onReset: () => void }> = ({
  onReset,
}) => (
  <ActionSheet.Root>
    <ActionSheet.Trigger
      render={
        <Toolbar.Button
          aria-label={t(($) => $.reset)}
          shape="circle"
        />
      }
    >
      <Button.Icon>
        <Symbol icon={sfArrowCounterclockwise} />
      </Button.Icon>
    </ActionSheet.Trigger>
    <ActionSheet.Popup>
      <ActionSheet.Header>
        <ActionSheet.Title>{t(($) => $.resetCards)}</ActionSheet.Title>
        <ActionSheet.Description>
          {t(($) => $.resetCardsDescription)}
        </ActionSheet.Description>
      </ActionSheet.Header>
      <ActionSheet.Actions>
        <ActionSheet.Action
          variant="destructive"
          onClick={onReset}
        >
          {t(($) => $.reset)}
        </ActionSheet.Action>
      </ActionSheet.Actions>
    </ActionSheet.Popup>
  </ActionSheet.Root>
);

/** Starts editing the cards of a page, if it has any. */
export const EditButton: FunctionComponent = () => {
  const { hasCards, setEditing } = useContext(EditingContext);

  if (!hasCards) return null;

  return (
    <Toolbar.Button
      aria-label={t(($) => $.editCards)}
      shape="circle"
      onClick={() => setEditing(true)}
    >
      <Button.Icon>
        <Symbol icon={sfPencil} />
      </Button.Icon>
    </Toolbar.Button>
  );
};

/** What's in the toolbar while the cards of a page are edited. */
export const EditingButtons: FunctionComponent = () => {
  const { setEditing } = useContext(EditingContext);
  const [layout, setLayout] = useContext(PageLayoutContext);

  return (
    <>
      {layout ? <ResetButton onReset={() => setLayout(undefined)} /> : null}
      <Toolbar.Button
        prominent
        aria-label={t(($) => $.done)}
        shape="circle"
        onClick={() => setEditing(false)}
      >
        <Button.Icon>
          <Symbol icon={sfCheckmark} />
        </Button.Icon>
      </Toolbar.Button>
    </>
  );
};
