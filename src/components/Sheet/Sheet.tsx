import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { useRef, type ComponentProps, type ReactNode } from 'react';
import { IconButton } from '../IconButton/IconButton';
import { useInstant } from '../../motion';
import s from './Sheet.module.css';

export type SheetProps = {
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
  /** Width of the sheet: 360, 480 or 640px, never wider than the window less 32px. */
  size?: 'sm' | 'md' | 'lg';
  /** Accessible name and tooltip of the close button. */
  closeLabel?: string;
  /** A SheetTrigger that opens the sheet and gets focus back when it closes. */
  trigger?: ReactNode;
};

/** A modal panel that slides in from the end edge and spans the window height. Built on Base UI. */
export function Sheet({
  open,
  onOpenChange,
  title,
  children,
  actions,
  size = 'md',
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
          data-size={size}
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
