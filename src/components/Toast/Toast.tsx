import { Toast as BaseToast } from '@base-ui/react/toast';
import { Component, useRef, type ReactNode, type RefObject } from 'react';
import { closeUp, topsOf, type Tops } from '../../behaviour/fold';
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

type CloseUpProps = {
  /** The toasts, so the stack updates when one changes. */
  toasts: unknown;
  viewport: RefObject<HTMLDivElement | null>;
  /** True from a key that closes a toast until the update it causes. */
  keyed: RefObject<boolean>;
  children: ReactNode;
};

/**
 * Closes the stack up when a toast begins to leave: the others glide to their places, or land at once
 * when a key closed it. A class, as getSnapshotBeforeUpdate is the one React call that reads the page
 * before an update changes it: where each toast was painted.
 */
class CloseUp extends Component<CloseUpProps> {
  private left = new WeakSet<Element>();

  getSnapshotBeforeUpdate(): Tops {
    const viewport = this.props.viewport.current;
    const shown = viewport ? [...viewport.querySelectorAll<HTMLElement>(`.${s.root}`)] : [];
    return topsOf(shown.filter((el) => el.getClientRects().length));
  }

  componentDidUpdate(_props: CloseUpProps, _state: never, before: Tops) {
    const keyed = this.props.keyed;
    const moves = !keyed.current;
    keyed.current = false;
    const leaving = [...before.keys()].filter((el) => el.hasAttribute('data-ending-style'));
    if (leaving.every((el) => this.left.has(el))) return;
    for (const el of leaving) this.left.add(el);
    closeUp(before, leaving, moves);
  }

  render() {
    return this.props.children;
  }
}

/**
 * Base UI moves focus on a close only from :focus-visible, and the toast it moves to must match it too for
 * the ring to draw. A key turns that on in Chrome and WebKit but not in Firefox.
 */
function showFocus(el: Element | null) {
  if (!(el instanceof HTMLElement) || el.matches(':focus-visible')) return;
  el.blur();
  el.focus({ focusVisible: true });
}

function ToastStack({ label }: { label: string }) {
  const { toasts, close } = BaseToast.useToastManager();
  const viewport = useRef<HTMLDivElement>(null);
  const keyed = useRef(false);
  return (
    <BaseToast.Portal>
      <BaseToast.Viewport ref={viewport} className={s.viewport} aria-label={label}>
        <CloseUp toasts={toasts} viewport={viewport} keyed={keyed}>
          {toasts
            .map((toast) => {
              const tone = (toast.type ?? 'info') as ToastTone;
              const text = String(toast.title ?? '');
              return (
                <BaseToast.Root
                  key={toast.id}
                  toast={toast}
                  className={s.root}
                  data-tone={tone}
                  onKeyDown={(event) => {
                    if (event.key !== 'Escape') return;
                    keyed.current = true;
                    const doc = event.currentTarget.ownerDocument;
                    showFocus(doc.activeElement);
                    queueMicrotask(() => showFocus(doc.activeElement));
                  }}
                >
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
                    <BaseToast.Action
                      className={s.action}
                      onClick={(event) => {
                        keyed.current = event.detail === 0;
                        close(toast.id);
                      }}
                    />
                  ) : null}
                  <BaseToast.Close
                    className={s.close}
                    aria-label={`Dismiss ${text}`}
                    aria-hidden={false}
                    onClick={(event) => {
                      keyed.current = event.detail === 0;
                    }}
                  >
                    <Icon name="close" />
                  </BaseToast.Close>
                </BaseToast.Root>
              );
            })
            .reverse()}
        </CloseUp>
      </BaseToast.Viewport>
    </BaseToast.Portal>
  );
}
