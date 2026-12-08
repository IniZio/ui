import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { cloneElement, useId, useRef, useState, type ReactElement } from 'react';
import s from './Tooltip.module.css';

/** How long the pointer rests on the control before the tooltip shows, in ms. os.js uses the same. */
const DELAY = 400;

/** Drops the attribute Base UI sets on an open trigger, which IconButton draws as pressed. */
const REST_LOOK = { 'data-popup-open': undefined };

export type TooltipProps = {
  /** Short plain text that names or explains the control. */
  label: string;
  /** The control it describes, such as an IconButton. It must pass DOM props and a ref through. */
  children: ReactElement;
};

/** A short label above a control, shown on hover after a delay and on keyboard focus. Built on Base UI. */
export function Tooltip({ label, children }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  return (
    <BaseTooltip.Root
      open={open}
      onOpenChange={(next, details) => {
        // The pointer left, but the control still has focus: keep the label, as os.js does.
        const focused = trigger.current !== null && trigger.current === document.activeElement;
        if (!next && details.reason === 'trigger-hover' && focused) return;
        setOpen(next);
      }}
    >
      <BaseTooltip.Trigger
        ref={trigger}
        render={(props) => cloneElement(children, { ...props, ...REST_LOOK })}
        delay={DELAY}
        closeOnClick={false}
        aria-describedby={open ? id : undefined}
      />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner className={s.positioner} side="top" align="center" sideOffset={6}>
          <BaseTooltip.Popup className={s.popup} id={id} role="tooltip">
            {label}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
