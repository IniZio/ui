import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { useRef, type ComponentProps, type ReactNode, type RefObject } from 'react';
import { useInstant } from '../../motion';
import { Kbd } from '../Kbd';
import s from './Dialog.module.css';

export type DialogProps = {
  /** Whether the dialog is shown. */
  open: boolean;
  /** Called with the next open state when the user closes or opens the dialog. */
  onOpenChange: (open: boolean) => void;
  /** Heading that names the dialog for assistive technology. */
  title: ReactNode;
  /** Supporting text under the title. */
  text: ReactNode;
  /** What the dialog asks for, such as fields, between the text and the buttons. */
  children?: ReactNode;
  /** Buttons shown at the bottom, right aligned. */
  actions: ReactNode;
  /** A DialogTrigger that opens the dialog and gets focus back when it closes. */
  trigger?: ReactNode;
  /** Shows "Esc to cancel" at the start of the action row. A touch screen has no Esc key, so it is hidden there. */
  hint?: boolean;
  /** The element that takes focus when the dialog opens, such as the first field. Without it focus goes to the first control from the keyboard, and to the dialog from a pointer. */
  initialFocus?: RefObject<HTMLElement | null>;
};

/** Modal dialog with a title, text and an action row. Built on Base UI. */
export function Dialog({
  open,
  onOpenChange,
  title,
  text,
  children,
  actions,
  trigger,
  hint = false,
  initialFocus,
}: DialogProps) {
  const popup = useRef<HTMLDivElement>(null);
  const instant = useInstant(open) ? '' : undefined;
  return (
    <BaseDialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger}
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className={s.backdrop} data-instant={instant} />
        <BaseDialog.Popup
          ref={popup}
          className={s.popup}
          data-instant={instant}
          initialFocus={
            initialFocus ?? ((openType) => (openType === 'keyboard' ? true : popup.current))
          }
        >
          <BaseDialog.Title className={s.title}>{title}</BaseDialog.Title>
          <BaseDialog.Description className={s.text}>{text}</BaseDialog.Description>
          {children ? <div className={s.body}>{children}</div> : null}
          <div className={s.actions}>
            {hint ? (
              <span className={s.hint} aria-hidden="true">
                <Kbd>Esc</Kbd> to cancel
              </span>
            ) : null}
            {actions}
          </div>
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

/** Opens the surrounding dialog when pressed. */
export function DialogTrigger(props: ComponentProps<typeof BaseDialog.Trigger>) {
  return <BaseDialog.Trigger {...props} />;
}

/** Closes the surrounding dialog when pressed. */
export function DialogClose(props: ComponentProps<typeof BaseDialog.Close>) {
  return <BaseDialog.Close {...props} />;
}
