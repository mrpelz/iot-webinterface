import './layer.css';

import { sfXmark } from '@bradleyhodges/sfsymbols/sfXmark';
import {
  Button,
  Popover,
  Sheet,
  Symbol,
  Toolbar,
  useSizeClass,
  Viewport,
} from '@mrpelz/uikit-ish';
import { ComponentChildren, FunctionComponent, VNode } from 'preact';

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
 */
export const Layer: FunctionComponent<{
  title: ComponentChildren;
  trigger: VNode;
}> = ({ children, title, trigger }) => {
  const isCompact = useSizeClass() === 'compact';

  // the bar is above it, not part of it
  const content = (
    <>
      <Viewport.Padding edge="block-start" />
      {children}
      <Viewport.Padding edge="block-end" />
    </>
  );

  if (isCompact) {
    return (
      <Sheet.Root>
        <Sheet.Trigger render={trigger} />
        <Sheet.Popup
          background="grouped"
          detent="medium"
        >
          <Sheet.Header>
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
      </Sheet.Root>
    );
  }

  return (
    <Popover.Root>
      <Popover.Trigger render={trigger} />
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup className="layer-popover">
            <Popover.Arrow />
            <Popover.Header>
              <Bar
                title={<Popover.Title render={<span />}>{title}</Popover.Title>}
              />
            </Popover.Header>
            <Popover.Body>{content}</Popover.Body>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
};
