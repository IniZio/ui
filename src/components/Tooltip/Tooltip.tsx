import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { cloneElement, useEffect, useId, useRef, useState, type ReactElement } from 'react';
import s from './Tooltip.module.css';

/** How long the pointer rests on the control before the first tooltip shows, in ms. os.js uses the same. */
const DELAY = 600;
/** For this long after a tooltip closes, the next one shows at once, in ms. os.js uses the same. */
const WARM = 400;

/** A finger has no hover, so a coarse pointer shows the label only on keyboard focus. os.js reads the same query. */
const COARSE = '(pointer: coarse)';

/** Tooltips on the page, shared so the next one can skip the delay and cut the last one's exit short. */
const shown = new Set<HTMLElement | null>();
let closedAt = -Infinity;
const popups = new Set<{ current: HTMLDivElement | null }>();

const warm = () => shown.size > 0 || performance.now() - closedAt < WARM;

export type TooltipProps = {
  /** Short plain text that names or explains the control. */
  label: string;
  /** Which side of the control it opens on. `end` is the inline end, to the right in a left-to-right page, as a rail's tooltip needs so it covers no control. Defaults to `top`. */
  side?: 'top' | 'end';
  /** Never shows, while the control stays the same element, as a Sidebar row does when it leaves the rail. */
  disabled?: boolean;
  /** The control it describes, such as a Button. It must pass DOM props and a ref through. */
  children: ReactElement<{ 'data-popup-open'?: string }>;
};

/** A short label above a control (or beside it with `side="end"`), shown on hover after a delay and on keyboard focus; under a coarse pointer, on keyboard focus only. Built on Base UI. */
export function Tooltip({ label, side = 'top', disabled = false, children }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const [instant, setInstant] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const pending = useRef<ReturnType<typeof setTimeout>>(undefined);
  const id = useId();
  const visible = open && !disabled;

  useEffect(() => {
    popups.add(popup);
    return () => {
      popups.delete(popup);
      clearTimeout(pending.current);
    };
  }, []);

  const show = (now: boolean) => {
    if (now) {
      for (const other of popups) {
        if (other !== popup) other.current?.getAnimations().forEach((a) => a.finish());
      }
    }
    shown.add(trigger.current);
    setInstant(now);
    setOpen(true);
  };
  const hide = (now: boolean) => {
    if (shown.delete(trigger.current)) closedAt = performance.now();
    setInstant(now);
    setOpen(false);
  };

  return (
    <BaseTooltip.Root
      open={visible}
      disabled={disabled}
      onOpenChange={(next, details) => {
        clearTimeout(pending.current);
        const hover = details.reason === 'trigger-hover';
        if (next && hover && matchMedia(COARSE).matches) return;
        if (next) {
          if (hover && !warm()) pending.current = setTimeout(() => show(false), DELAY);
          else show(true);
          return;
        }
        // The pointer left, but the control still has focus: keep the label, as os.js does.
        const focused = trigger.current !== null && trigger.current === document.activeElement;
        if (hover && focused) return;
        hide(!hover);
      }}
    >
      <BaseTooltip.Trigger
        ref={trigger}
        render={cloneElement(children, { 'data-popup-open': children.props['data-popup-open'] })}
        delay={0}
        closeDelay={0}
        closeOnClick={false}
        aria-describedby={visible ? id : undefined}
      />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner
          className={s.positioner}
          side={side === 'end' ? 'inline-end' : 'top'}
          align="center"
          sideOffset={6}
        >
          <BaseTooltip.Popup
            ref={popup}
            className={s.popup}
            id={id}
            role="tooltip"
            data-instant={instant ? '' : undefined}
          >
            {label}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
