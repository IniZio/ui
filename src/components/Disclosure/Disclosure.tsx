import { Children, isValidElement } from 'react';
import { flushSync } from 'react-dom';
import { fold } from '../../behaviour/fold';
import type { ComponentProps, MouseEvent, ReactNode } from 'react';
import { cx } from '../../cx';
import { Icon } from '../Icon';
import s from './Disclosure.module.css';

export type DisclosureProps = Omit<ComponentProps<'details'>, 'open' | 'children'> & {
  /** The text of the head. It stays on one line and ends in an ellipsis when the column is narrower. A string or number label also sets the span's title to the full text. For a label with elements, set the title on the element, as plain HTML does on the span. */
  label: ReactNode;
  /** md is a 24px head in strong text. sm is a regular line with 3px above and below. */
  size?: 'sm' | 'md';
  /** Whether the content shows at first. The reader opens and closes it from then on. */
  defaultOpen?: boolean;
  /** Whether the content shows, when you keep that state. The head asks for a change through onOpenChange and the disclosure waits for you to set open. */
  open?: boolean;
  /** Called once each time the reader asks to open or close it, with the state they ask for. */
  onOpenChange?: (open: boolean) => void;
  /** The content that folds. It sits under the head as it is, with no indent. */
  children?: ReactNode;
};

/** The label as plain text for a hover title, or nothing when it holds an element. */
function labelTitle(label: ReactNode) {
  const parts = Children.toArray(label);
  return parts.some(isValidElement) ? undefined : parts.join('') || undefined;
}

/** A native details with a quiet head that folds a block of content. It folds with no script. */
export function Disclosure({
  label,
  size = 'md',
  defaultOpen = false,
  open,
  onOpenChange,
  children,
  className,
  ...rest
}: DisclosureProps) {
  const controlled = open !== undefined;
  function toggle(event: MouseEvent<HTMLElement>) {
    const details = event.currentTarget.closest('details');
    if (!details) return;
    event.preventDefault();
    const next = !details.open;
    const flip = () => {
      if (!controlled) details.open = next;
      flushSync(() => onOpenChange?.(next));
    };
    fold(details, flip, event.detail > 0);
  }
  return (
    <details
      {...rest}
      className={cx(s.root, className)}
      data-size={size}
      open={controlled ? open : defaultOpen || undefined}
    >
      <summary className={s.head} onClick={toggle}>
        <Icon name="chevron-right" className={s.marker} />
        <span className={s.label} title={labelTitle(label)}>
          {label}
        </span>
      </summary>
      {children}
    </details>
  );
}
