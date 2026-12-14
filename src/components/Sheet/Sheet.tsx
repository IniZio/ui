import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { useRef, type ComponentProps, type ReactNode } from 'react';
import { IconButton } from '../IconButton/IconButton';
import { useInstant } from '../../motion';
import s from './Sheet.module.css';

type SheetBase = {
  /** Whether the sheet is shown. */
  open: boolean;
  /** Called with the next open state when the user closes or opens the sheet. */
  onOpenChange: (open: boolean) => void;
  /** Heading that names the sheet for assistive technology. */
  title: ReactNode;
  /** The body. It scrolls when it is taller than the window. */
  children: ReactNode;
  /** Buttons in the foot, right aligned. Without them there is no foot. */
  actions?: ReactNode;
  /**
   * The body has no padding and its one child stretches to it, even an iframe, and scrolls itself, as a
   * viewer does.
   */
  fill?: boolean;
  /** Accessible name and tooltip of the close button. */
  closeLabel?: string;
  /** A SheetTrigger that opens the sheet and gets focus back when it closes. */
  trigger?: ReactNode;
};

/** Which edge the sheet is docked to. Only a sheet on the start or end edge has a width to choose. */
type SheetEdge =
  | {
      /** The end edge, full height: a side sheet. 'start' is its mirror, docked to the start edge. */
      side?: 'end' | 'start';
      /** Width of the sheet: 360, 480 or 640px, never wider than the window less 32px. */
      size?: 'sm' | 'md' | 'lg';
    }
  | {
      /**
       * The bottom edge, full width: a bottom sheet with a grabber, as on a phone. It fits its body, stops 48px
       * short of the top of the window, and clears the bottom safe area. From 1024px wide it is a centred 640px
       * card, and its grabber shows under a touch screen only.
       */
      side: 'bottom';
      size?: never;
    };

export type SheetProps = SheetBase & SheetEdge;

/**
 * A modal panel that slides in from the end edge (or the start edge) and spans the window height, or rises from the bottom
 * edge as a bottom sheet. Built on Base UI.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  children,
  actions,
  side = 'end',
  size = 'md',
  fill = false,
  closeLabel = 'Close',
  trigger,
}: SheetProps) {
  const body = useRef<HTMLDivElement>(null);
  const instant = useInstant(open) ? '' : undefined;
  return (
    <BaseDialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger}
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className={s.backdrop} data-instant={instant} />
        <BaseDialog.Popup
          initialFocus={body}
          className={s.popup}
          data-side={side}
          data-size={side === 'bottom' ? undefined : size}
          data-fill={fill ? '' : undefined}
          data-instant={instant}
        >
          <div className={s.head}>
            <BaseDialog.Title className={s.title}>{title}</BaseDialog.Title>
            <BaseDialog.Close render={<IconButton icon="close" label={closeLabel} />} />
          </div>
          <div ref={body} tabIndex={-1} className={s.body}>
            {children}
          </div>
          {actions ? <div className={s.foot}>{actions}</div> : null}
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

/** Opens the surrounding sheet when pressed. */
export function SheetTrigger(props: ComponentProps<typeof BaseDialog.Trigger>) {
  return <BaseDialog.Trigger {...props} />;
}

/** Closes the surrounding sheet when pressed. */
export function SheetClose(props: ComponentProps<typeof BaseDialog.Close>) {
  return <BaseDialog.Close {...props} />;
}
