import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../../cx';
import { renderGlyph, type GlyphSlot } from '../../glyph-slot';
import s from './SaveBar.module.css';

export type SaveBarProps = Omit<ComponentProps<'div'>, 'children' | 'aria-label'> & {
  /** Accessible name of the region. */
  label?: string;
  /** What is pending, such as "Unsaved changes". */
  message: ReactNode;
  /** The buttons that settle it, such as Discard and Save changes. */
  actions: ReactNode;
  /** The mark before the message, by package glyph name or as a node. Defaults to the alert glyph. null leaves it out, as a count of selected rows does. */
  glyph?: GlyphSlot | null;
  /** save spans its region, for unsaved changes. selection fits its content, at least 360px, centred, for a count of selected rows with their actions. Below 640px wide both dock to the bottom edge across the width. */
  variant?: 'save' | 'selection';
};

/** A bar that floats over the bottom of a form while it has unsaved changes: the message at the start, the buttons at the end. */
export function SaveBar({
  label = 'Unsaved changes',
  message,
  actions,
  glyph = 'circle-alert',
  variant = 'save',
  className,
  ...rest
}: SaveBarProps) {
  return (
    <div
      {...rest}
      role="region"
      aria-label={label}
      className={cx(s.root, className)}
      data-variant={variant === 'selection' ? variant : undefined}
    >
      <span className={s.message}>
        {glyph !== null && renderGlyph(glyph)}
        {message}
      </span>
      <div className={s.actions}>{actions}</div>
    </div>
  );
}
