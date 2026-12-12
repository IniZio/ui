import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../../cx';
import { renderGlyph, type GlyphSlot } from '../../glyph-slot';
import s from './Timeline.module.css';

export type TimelineProps = ComponentProps<'div'> & {
  /** Row height: default is 32px a line, compact is 28px. */
  density?: 'default' | 'compact';
};

/** A list of events, oldest first, joined by a thin rail between their leading marks. It is a role list of divs, as List is, so a list the product puts in an event keeps its own defaults. */
export function Timeline({ density = 'default', className, ...rest }: TimelineProps) {
  return <div {...rest} role="list" className={cx(s.root, className)} data-density={density} />;
}

export type TimelineItemProps = Omit<ComponentProps<'div'>, 'children'> &
  (
    | {
        /** A person, such as a 20px sm Avatar. */
        avatar: ReactNode;
        glyph?: never;
        tone?: never;
      }
    | {
        /** What kind of event it was, by package glyph name or as a node. It sits in a small disc. */
        glyph: GlyphSlot;
        avatar?: never;
        /** The hue of the glyph. A failure is bad, a finished step is ok. */
        tone?: 'neutral' | 'ok' | 'bad' | 'warn' | 'info';
      }
  ) & {
    /** What happened, as running text. Put a name or a key word in Text with weight strong. */
    children: ReactNode;
    /** When it happened, relative to now, such as "12m ago". It sits at the end of the row. */
    time?: ReactNode;
    /** The moment as a machine-readable date, for the time element. */
    dateTime?: string;
  };

/** One event in a Timeline: a leading avatar or glyph, rich text and a relative time. */
export function TimelineItem({
  avatar,
  glyph,
  tone = 'neutral',
  children,
  time,
  dateTime,
  className,
  ...rest
}: TimelineItemProps) {
  return (
    <div {...rest} role="listitem" className={cx(s.item, className)}>
      <span className={s.lead}>
        {glyph !== undefined ? (
          <span className={s.glyph} data-tone={tone}>
            {renderGlyph(glyph)}
          </span>
        ) : (
          avatar
        )}
      </span>
      <div className={s.text}>{children}</div>
      {time !== undefined ? (
        <time className={s.time} dateTime={dateTime}>
          {time}
        </time>
      ) : null}
    </div>
  );
}
