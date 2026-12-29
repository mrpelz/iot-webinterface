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
import { useCallback, useState } from 'preact/hooks';

import { CloseLayerContext } from '../hooks/use-close-layer.js';
import { theme$ } from '../state/theme.js';
import { t } from '../state/translation.js';
import { Stop, StopContext } from './stop.js';

const createSheetStop = (name: string, children: ComponentChildren) => (
  <Sheet.SnapGroup
    className="stop"
    value={name}
  >
    {children}
  </Sheet.SnapGroup>
);

const Bar: FunctionComponent<{ close?: VNode; title: ComponentChildren }> = ({
  close,
  title,
}) => (
  <Toolbar.Root placement="block-start">
    <Toolbar.Title>{title}</Toolbar.Title>
    <Toolbar.Trailing>{close}</Toolbar.Trailing>
  </Toolbar.Root>
);

/**
 * Shows something above the page, for what is only worth a look: a sheet on a
 * phone, a popover where there is more room.
 *
 * A sheet is as high as what's in it, as far as it fits on the screen. Only then
 * its content is scrolled. If there is a `Stop` in there, it's opened up to that.
 *
 * What it's opened from can be a card in a color scheme of its own (e.g. of a
 * light which is on), so it's given the one of the app.
 */
export const Layer: FunctionComponent<{
  onOpenChange?: (isOpen: boolean) => void;
  title: ComponentChildren;
  trigger: VNode;
}> = ({ children, onOpenChange, title, trigger }) => {
  const isCompact = useSizeClass() === 'compact';
  const [isOpen, setIsOpen] = useState(false);
  const [card, setCard] = useState<Element | null>();

  const setOpen = useCallback(
    (open: boolean) => {
      setIsOpen(open);
      onOpenChange?.(open);
    },
    [onOpenChange],
  );
  const close = useCallback(() => setOpen(false), [setOpen]);

  const content = (
    <CloseLayerContext.Provider value={close}>
      <Viewport.Padding edge="block-start" />
      {children}
    </CloseLayerContext.Provider>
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
                        aria-label={t(($) => $.close)}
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
            <Sheet.Content>
              <StopContext.Provider value={createSheetStop}>
                {content}
                <Stop name="all">
                  <Viewport.Padding edge="block-end" />
                </Stop>
              </StopContext.Provider>
            </Sheet.Content>
          </Sheet.Popup>
        </Settings.Provider>
      </Sheet.Root>
    );
  }

  return (
    <Popover.Root
      open={isOpen}
      onOpenChange={(open, { trigger: opener }) => {
        if (open) setCard(opener?.closest('.uikit-card-root'));
        setOpen(open);
      }}
    >
      <Popover.Trigger render={trigger} />
      <Settings.Provider
        colorScheme={theme$.value}
        render={<span hidden />}
      >
        <Popover.Portal>
          {/* it belongs to all of the card, not just to the button in its corner */}
          <Popover.Positioner anchor={card ?? undefined}>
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
