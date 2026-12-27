import './layer.css';

import { sfXmark } from '@bradleyhodges/sfsymbols/sfXmark';
import {
  Button,
  Popover,
  Settings,
  Sheet,
  Symbol,
  Toolbar,
  useSizeClass,
  Viewport,
} from '@mrpelz/uikit-ish';
import { ComponentChildren, FunctionComponent, VNode } from 'preact';
import { useState } from 'preact/hooks';

import { theme$ } from '../state/theme.js';
import { getLabel } from '../state/translation.js';

const Bar: FunctionComponent<{ close?: VNode; title: ComponentChildren }> = ({
  close,
  title,
}) => (
  <Toolbar.Root>
    <Toolbar.Title>{title}</Toolbar.Title>
    <Toolbar.Trailing>{close}</Toolbar.Trailing>
  </Toolbar.Root>
);

/**
 * Shows something above the page, for what is only worth a look: a sheet on a
 * phone, a popover where there is more room.
 *
 * What it's opened from can be a card in a color scheme of its own (e.g. of a
 * light which is on), so it's given the one of the app.
 */
export const Layer: FunctionComponent<{
  children?: ComponentChildren | ((close: () => void) => ComponentChildren);
  title: ComponentChildren;
  trigger: VNode;
}> = ({ children, title, trigger }) => {
  const isCompact = useSizeClass() === 'compact';
  const [isOpen, setOpen] = useState(false);

  // starts right below the bar, which has a margin already
  const content = (
    <>
      <Viewport.Padding
        edge="block-start"
        margin={0}
      />
      {typeof children === 'function'
        ? children(() => setOpen(false))
        : children}
      <Viewport.Padding edge="block-end" />
    </>
  );

  if (isCompact) {
    return (
      <Sheet.Root
        open={isOpen}
        onOpenChange={(open) => setOpen(open)}
      >
        <Sheet.Trigger render={trigger} />
        <Settings.Provider
          colorScheme={theme$.value}
          render={<span hidden />}
        >
          <Sheet.Popup
            background="grouped"
            detent="medium"
          >
            <Sheet.Header>
              <Sheet.Grabber />
              <Bar
                title={<Sheet.Title render={<span />}>{title}</Sheet.Title>}
                close={
                  <Sheet.Close
                    render={
                      <Toolbar.Button
                        aria-label={getLabel('close')}
                        shape="circle"
                      />
                    }
                  >
                    <Button.Icon>
                      <Symbol icon={sfXmark} />
                    </Button.Icon>
                  </Sheet.Close>
                }
              />
            </Sheet.Header>
            <Sheet.Content>{content}</Sheet.Content>
          </Sheet.Popup>
        </Settings.Provider>
      </Sheet.Root>
    );
  }

  return (
    <Popover.Root
      open={isOpen}
      onOpenChange={(open) => setOpen(open)}
    >
      <Popover.Trigger render={trigger} />
      <Settings.Provider
        colorScheme={theme$.value}
        render={<span hidden />}
      >
        <Popover.Portal>
          <Popover.Positioner>
            <Popover.Popup className="layer-popover">
              <Popover.Arrow />
              <Popover.Header>
                <Bar
                  title={
                    <Popover.Title render={<span />}>{title}</Popover.Title>
                  }
                />
              </Popover.Header>
              <Popover.Body>{content}</Popover.Body>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Settings.Provider>
    </Popover.Root>
  );
};
