import type { ComponentProps, ReactNode } from 'react';
import { Icon, type GlyphName } from '../Icon/Icon';
import s from './EmptyState.module.css';

export type EmptyStateProps = Omit<ComponentProps<'div'>, 'title' | 'children'> & {
  /** What is missing, in a few words. */
  title: ReactNode;
  /** One sentence on why it is empty or what to do next. */
  text?: ReactNode;
  /** The next step, usually a Button. */
  action?: ReactNode;
  /** The glyph above the title. */
  glyph?: GlyphName;
  /** Level of the title heading, so the page outline stays in order. */
  headingLevel?: 2 | 3 | 4;
};

/** Says that a list or pane has nothing in it yet and offers the next step. */
export function EmptyState({
  title,
  text,
  action,
  glyph = 'box',
  headingLevel = 3,
  ...rest
}: EmptyStateProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <div {...rest} className={s.root}>
      <Icon name={glyph} />
      <Heading className={s.title}>{title}</Heading>
      {text ? <p className={s.text}>{text}</p> : null}
      {action ? <div className={s.action}>{action}</div> : null}
    </div>
  );
}
