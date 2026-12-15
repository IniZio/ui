import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../../cx';
import { Icon } from '../Icon/Icon';
import type { GlyphName } from '../../icons/glyphs';
import s from './Pin.module.css';

export type PinState =
  'open' | 'selected' | 'draft' | 'resolved' | 'outdated' | 'page-gone' | 'hollow';

type PinOwnProps = {
  /** open is a placed thread. selected is the thread in view. draft is a new comment being written. resolved is closed. outdated lost its anchor. page-gone is on a page that no longer exists. hollow is not yet placed. */
  state: PinState;
  /** The thread's number. 1 to 99 shows as digits, anything else as the message glyph. */
  number?: number;
  /** Turns the pin into a stack marker for this many threads and shows the count. */
  count?: number;
  /** The accessible name, such as "Thread 3". */
  label: string;
  /** Lights the pin as if under the pointer, such as while its thread row is hovered. */
  highlighted?: boolean;
};

export type PinProps =
  | (Omit<ComponentProps<'button'>, 'children'> &
      PinOwnProps & {
        /** overlay is a button the caller positions over content. inline is a mark at the start of a row. */
        placement?: 'overlay';
      })
  | (Omit<ComponentProps<'span'>, 'children'> & PinOwnProps & { placement: 'inline' });

const STATE_GLYPH: Partial<Record<PinState, GlyphName>> = {
  draft: 'plus',
  resolved: 'tick',
  outdated: 'unlink',
  'page-gone': 'file-x',
};

function content(state: PinState, number?: number, count?: number): ReactNode {
  if (count !== undefined) return <span className={s.number}>{count > 99 ? '99+' : count}</span>;
  const glyph = STATE_GLYPH[state];
  if (glyph) return <Icon name={glyph} />;
  if (number !== undefined && Number.isInteger(number) && number >= 1 && number <= 99)
    return <span className={s.number}>{number}</span>;
  return <Icon name="message-square" />;
}

/** A numbered comment marker: a button over content the product does not control, or a mark at the start of a thread row. */
export function Pin(props: PinProps) {
  const {
    state,
    number,
    count,
    label,
    highlighted,
    className,
    placement = 'overlay',
    ...rest
  } = props;
  const shared = {
    className: cx(s.root, className),
    'aria-label': label,
    'data-pin': state,
    'data-placement': placement,
    'data-stack': count === undefined ? undefined : '',
    'data-highlighted': highlighted ? '' : undefined,
  };
  if (placement === 'inline') {
    return (
      <span {...(rest as ComponentProps<'span'>)} {...shared} role="img">
        {content(state, number, count)}
      </span>
    );
  }
  return (
    <button type="button" {...(rest as ComponentProps<'button'>)} {...shared}>
      {content(state, number, count)}
    </button>
  );
}
