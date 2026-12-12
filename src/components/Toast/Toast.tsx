import { Toast as BaseToast } from '@base-ui/react/toast';
import type { ReactNode } from 'react';
import { Icon, type GlyphName } from '../Icon/Icon';
import s from './Toast.module.css';

export type ToastTone = 'ok' | 'info' | 'warn' | 'bad';

const GLYPH = {
  ok: 'status-ok',
  info: 'circle-dot',
  warn: 'circle-alert',
  bad: 'status-bad',
} as const satisfies Record<ToastTone, GlyphName>;

export type ToastOptions = {
  /** The message, in one short sentence. It is also the toast's accessible name. */
  text: string;
  /** A second line under the message, for the detail. */
  description?: string;
  /** What the toast reports. Sets the glyph shape and colour. */
  tone?: ToastTone;
  /** A button after the message, such as Undo. Pressing it also dismisses the toast. */
  action?: { label: string; onClick?: () => void };
  /** Milliseconds before the toast dismisses itself. The timer pauses on hover and focus. */
  timeout?: number;
};

export type ToastProviderProps = {
  /** The app. Any component below it can call useToast. */
  children: ReactNode;
  /** Names the corner stack for assistive technology. Give another name when the page has a region called Notifications. */
  label?: string;
};

/** Holds the toast queue and draws the corner stack. Mount it once, near the root. */
export function ToastProvider({ children, label = 'Notifications' }: ToastProviderProps) {
  return (
    <BaseToast.Provider limit={5}>
      {children}
      <ToastStack label={label} />
    </BaseToast.Provider>
  );
}

/** Returns add, to show a toast, and close, to dismiss one by the id add returned. */
export function useToast() {
  const { add, close } = BaseToast.useToastManager();
  return {
    add: ({ text, description, tone = 'info', action, timeout }: ToastOptions): string =>
      add({
        title: text,
        description,
        type: tone,
        timeout,
        actionProps: action ? { children: action.label, onClick: action.onClick } : undefined,
      }),
    close,
  };
}

function ToastStack({ label }: { label: string }) {
  const { toasts, close } = BaseToast.useToastManager();
  return (
    <BaseToast.Portal>
      <BaseToast.Viewport className={s.viewport} aria-label={label}>
        {toasts
          .map((toast) => {
            const tone = (toast.type ?? 'info') as ToastTone;
            const text = String(toast.title ?? '');
            return (
              <BaseToast.Root key={toast.id} toast={toast} className={s.root} data-tone={tone}>
                <Icon name={GLYPH[tone]} />
                {toast.description ? (
                  <div className={s.body}>
                    <BaseToast.Title className={s.text} />
                    <BaseToast.Description className={s.detail} />
                  </div>
                ) : (
                  <BaseToast.Title className={s.text} />
                )}
                {toast.actionProps ? (
                  <BaseToast.Action className={s.action} onClick={() => close(toast.id)} />
                ) : null}
                <BaseToast.Close
                  className={s.close}
                  aria-label={`Dismiss ${text}`}
                  aria-hidden={false}
                >
                  <Icon name="close" />
                </BaseToast.Close>
              </BaseToast.Root>
            );
          })
          .reverse()}
      </BaseToast.Viewport>
    </BaseToast.Portal>
  );
}
