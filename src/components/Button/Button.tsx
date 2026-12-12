import { Children, isValidElement, type ComponentProps } from 'react';
import { cx } from '../../cx';
import { Icon } from '../Icon/Icon';
import { Kbd } from '../Kbd';
import s from './Button.module.css';

export type ButtonProps = ComponentProps<'button'> & {
  /** Visual weight of the button. */
  variant?: 'default' | 'quiet' | 'primary' | 'danger' | 'destructive';
  /** Control height. */
  size?: 'sm' | 'md';
  /** Keys of the shortcut that does the same thing, shown as a hint after the label. */
  shortcut?: readonly string[];
  /** An action is running. The button keeps its look and size, shows a turning glyph, ignores presses, and keeps focus. */
  busy?: boolean;
  /** Below 640px wide a button that leads with a glyph shows the glyph alone, in a control square. Its text stays its name. */
  collapse?: boolean;
};

/**
 * Triggers an action. Renders a native button with data-variant and data-size.
 * Busy sets aria-busy and aria-disabled, not disabled, so a person who pressed it keeps focus.
 * The glyph takes a leading icon's place, or sits over the label, which stays in the accessible name.
 */
export function Button({
  variant = 'default',
  size = 'md',
  type = 'button',
  busy = false,
  collapse = false,
  shortcut,
  className,
  onClick,
  children,
  ...rest
}: ButtonProps) {
  const only = Children.toArray(children);
  const iconOnly = only.length === 1 && isValidElement(only[0]) && only[0].type === Icon;
  return (
    <button
      {...rest}
      type={type}
      className={cx(s.root, className)}
      data-variant={variant}
      data-size={size}
      data-icon-only={iconOnly ? '' : undefined}
      data-collapse={collapse ? '' : undefined}
      aria-keyshortcuts={shortcut?.join('+')}
      aria-busy={busy ? true : undefined}
      aria-disabled={busy ? true : rest['aria-disabled']}
      onClick={busy ? (event) => event.preventDefault() : onClick}
    >
      {children}
      {shortcut ? (
        <span className={s.keys} aria-hidden="true">
          {shortcut.map((key) => (
            <Kbd key={key}>{key}</Kbd>
          ))}
        </span>
      ) : null}
      {busy ? <Icon className={s.glyph} name="status-run" /> : null}
    </button>
  );
}
