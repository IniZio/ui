import { Popover as BasePopover } from '@base-ui/react/popover';
import {
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cx } from '../../cx';
import { useInstant } from '../../motion';
import { tabbables } from '../../behaviour/dialog';
import { useNarrow } from '../../narrow';
import s from './Popover.module.css';

type PopoverBase = {
  /** The button that opens the panel. It gets the panel's ARIA state and focus back on close. */
  trigger: ReactElement;
  /** PopoverSection elements, in order. */
  children: ReactNode;
  /** Buttons in the action row at the bottom, right aligned. Without them there is no row. */
  footer?: ReactNode;
  /** Whether the panel is shown, for a controlled panel. */
  open?: boolean;
  /** Whether the panel starts shown, for an uncontrolled panel. */
  defaultOpen?: boolean;
  /** Called with the next open state when the user opens or closes the panel. */
  onOpenChange?: (open: boolean) => void;
  /** Which edge of the trigger the panel lines up with. */
  align?: 'start' | 'center' | 'end';
};

export type PopoverProps = PopoverBase &
  (
    | {
        /** A heading at the top of the panel. It names the panel for assistive technology. */
        title: ReactNode;
        label?: never;
      }
    | {
        /** The accessible name of a panel with no visible heading. */
        label: string;
        title?: never;
      }
  );

/**
 * A panel anchored to its trigger, for controls that belong to the thing the trigger names, such as the
 * display options of a list. Focus moves in when it opens, and Escape closes it and returns focus. Built on Base UI.
 */
export function Popover({
  trigger,
  children,
  footer,
  title,
  label,
  open,
  defaultOpen = false,
  onOpenChange,
  align = 'start',
}: PopoverProps) {
  const [own, setOwn] = useState(defaultOpen);
  const shown = open ?? own;
  const instant = useInstant(shown) ? '' : undefined;
  const narrow = useNarrow();
  return (
    <BasePopover.Root
      open={shown}
      onOpenChange={(next) => {
        setOwn(next);
        onOpenChange?.(next);
      }}
    >
      <BasePopover.Trigger render={trigger} />
      <BasePopover.Portal>
        <BasePopover.Backdrop className={s.backdrop} />
        <BasePopover.Positioner className={s.positioner} side="bottom" align={align} sideOffset={4}>
          <BasePopover.Popup
            className={s.popup}
            data-instant={instant}
            aria-label={label}
            onKeyDown={narrow ? wrapTab : undefined}
          >
            {title ? <BasePopover.Title className={s.title}>{title}</BasePopover.Title> : null}
            {children}
            {footer ? <div className={s.footer}>{footer}</div> : null}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}

/** On a phone the panel is a sheet over a scrim, so Tab and Shift+Tab wrap inside it, as os.js does. */
function wrapTab(event: KeyboardEvent<HTMLDivElement>) {
  if (event.key !== 'Tab') return;
  const items = tabbables(event.currentTarget);
  const first = items[0];
  const last = items[items.length - 1];
  if (!first || !last) return;
  const leaving = event.shiftKey
    ? event.target === first || event.target === event.currentTarget
    : event.target === last;
  if (!leaving) return;
  event.preventDefault();
  (event.shiftKey ? last : first).focus();
}

export type PopoverSectionProps = ComponentProps<'div'>;

/** A band of controls in a Popover. A hairline splits it from the band before it. */
export function PopoverSection({ className, ...rest }: PopoverSectionProps) {
  return <div {...rest} className={cx(s.section, className)} />;
}
