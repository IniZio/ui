import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../../cx';
import { renderGlyph, type GlyphSlot } from '../../glyph-slot';
import s from './EmptyState.module.css';

export type EmptyStateProps = Omit<ComponentProps<'div'>, 'title' | 'children'> & {
  /** What is missing, in a few words. */
  title: ReactNode;
  /** One sentence on why it is empty or what to do next. */
  text?: ReactNode;
  /** The next step, usually a Button. */
  action?: ReactNode;
  /** The glyph above the title: a package glyph name, or any node, which is placed as it is. */
  glyph?: GlyphSlot;
  /** Level of the title heading, so the page outline stays in order. */
  headingLevel?: 1 | 2 | 3 | 4;
};

/** Says that a list or pane has nothing in it yet and offers the next step. */
export function EmptyState({
  title,
  text,
  action,
  glyph = 'box',
  headingLevel = 3,
  className,
  ...rest
}: EmptyStateProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <div {...rest} className={cx(s.root, className)}>
      {renderGlyph(glyph)}
      <Heading className={s.title}>{title}</Heading>
      {text ? <p className={s.text}>{text}</p> : null}
      {action ? <div className={s.action}>{action}</div> : null}
    </div>
  );
}
