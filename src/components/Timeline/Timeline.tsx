import { createContext, useContext, type ComponentProps, type ReactNode } from 'react';
import { cx } from '../../cx';
import { renderGlyph, type GlyphSlot } from '../../glyph-slot';
import s from './Timeline.module.css';

type TimePlacement = 'end' | 'start';

const Placement = createContext<TimePlacement>('end');

export type TimelineProps = ComponentProps<'div'> & {
  /** Row height: default is 32px a line, compact is 28px. */
  density?: 'default' | 'compact';
  /** Where an item's time sits. end puts it after the text. start makes a ledger: the times fill a fixed gutter before the marks, in a tabular mono face, so the marks line up whatever the times are. */
  timePlacement?: TimePlacement;
};

/** A list of events, oldest first, joined by a thin rail between their leading marks. It is a role list of divs, as List is, so a list the product puts in an event keeps its own defaults. */
export function Timeline({
  density = 'default',
  timePlacement = 'end',
  className,
  ...rest
}: TimelineProps) {
  return (
    <Placement value={timePlacement}>
      <div
        {...rest}
        role="list"
        className={cx(s.root, className)}
        data-density={density}
        data-time={timePlacement === 'start' ? 'start' : undefined}
      />
    </Placement>
  );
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
    /** When it happened, such as "12m ago" or "17:31". It sits at the end of the row, or in the gutter before the mark when the Timeline sets timePlacement to start. */
    time?: ReactNode;
    /** The moment as a machine-readable date, for the time element. */
    dateTime?: string;
    /** The one event still happening. Its mark pulses gently, unless the person asks for less motion, and the row is announced politely when it changes. */
    live?: boolean;
  };

/** One event in a Timeline: a leading avatar or glyph, rich text and a relative time. */
export function TimelineItem({
  avatar,
  glyph,
  tone = 'neutral',
  children,
  time,
  dateTime,
  live = false,
  className,
  ...rest
}: TimelineItemProps) {
  const placement = useContext(Placement);
  const when =
    time !== undefined ? (
      <time className={s.time} dateTime={dateTime}>
        {time}
      </time>
    ) : null;
  return (
    <div
      {...rest}
      role="listitem"
      className={cx(s.item, className)}
      data-live={live ? '' : undefined}
      aria-live={live ? 'polite' : undefined}
    >
      {placement === 'start' ? when : null}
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
      {placement === 'end' ? when : null}
    </div>
  );
}
