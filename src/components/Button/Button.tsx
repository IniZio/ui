import { Children, isValidElement } from 'react';
import { controlElement, type ControlProps } from '../../control-element';
import { cx } from '../../cx';
import { Icon } from '../Icon/Icon';
import { Kbd } from '../Kbd';
import s from './Button.module.css';

type ButtonOwn = {
  /**
   * Visual weight of the button. Accent is the theme's accent fill, for the one brand action of a screen.
   * Inline is an action inside a sentence: no box, the sentence's type and colour, an underline. It stays on one line, and has no size and no busy glyph.
   */
  variant?: 'default' | 'quiet' | 'primary' | 'danger' | 'destructive' | 'accent' | 'inline';
  /** Control height. */
  size?: 'sm' | 'md';
  /** Keys of the shortcut that does the same thing, shown as a hint after the label. */
  shortcut?: readonly string[];
  /** An action is running. The button keeps its look and size, shows a turning glyph, ignores presses, and keeps focus. */
  busy?: boolean;
  /** Below 640px wide a button that leads with a glyph shows the glyph alone, in a control square. Its text stays its name. */
  collapse?: boolean;
};

/** A native button, or with `href` a link with the same look, focus ring and knobs. */
export type ButtonProps = ControlProps & ButtonOwn;

/**
 * Triggers an action. Renders a native button, or a link when given `href`, with data-variant and data-size.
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
  children,
  ...rest
}: ButtonProps) {
  const { Tag, attrs } = controlElement({ ...rest, type }, busy);
  const only = Children.toArray(children);
  const iconOnly = only.length === 1 && isValidElement(only[0]) && only[0].type === Icon;
  return (
    <Tag
      {...attrs}
      className={cx(s.root, className)}
      data-variant={variant}
      data-size={size}
      data-icon-only={iconOnly ? '' : undefined}
      data-collapse={collapse ? '' : undefined}
      aria-keyshortcuts={shortcut?.join('+')}
      aria-busy={busy ? true : undefined}
    >
      {children}
      {shortcut ? (
        <span className={s.keys} aria-hidden="true">
          {shortcut.map((key) => (
            <Kbd key={key}>{key}</Kbd>
          ))}
        </span>
      ) : null}
      {busy && variant !== 'inline' ? <Icon className={s.glyph} name="status-run" /> : null}
    </Tag>
  );
}
