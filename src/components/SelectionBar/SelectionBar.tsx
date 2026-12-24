import type { ComponentProps, ReactNode } from 'react';
import { useLayoutEffect, useRef } from 'react';
import { attachRef } from '../../attach-ref';
import { settleBar } from '../../behaviour/fold';
import { useInstant } from '../../motion';
import { moveInSelection } from '../../behaviour/selection-bar';
import { cx } from '../../cx';
import { IconButton } from '../IconButton';
import { Text } from '../Text';
import s from './SelectionBar.module.css';

export type SelectionBarProps = Omit<ComponentProps<'div'>, 'children' | 'aria-label'> & {
  /** How many items are selected. It reads as "3 selected" and is announced politely when it changes. */
  count: number;
  /** Clears the selection. The clear button at the start runs it. */
  onClear: () => void;
  /** The bulk actions, such as small quiet Buttons, in toolbar order: quiet, default, disabled, then danger last. They sit at the far end. */
  children?: ReactNode;
  /** Names the toolbar for assistive technology. */
  label?: string;
  /** The word after the count. */
  countLabel?: string;
  /** The name of the clear button, also shown as its tooltip, such as "Clear selection (Esc)". */
  clearLabel?: string;
  /**
   * Where the bar sits. `row` takes the filter row's place, a 40px toolbar row inside the pane. `bar` takes
   * the page header's place: the box of `<TopBar variant="pane" edge="always">` (its height, inline padding,
   * paper and bottom hairline), so nothing below it moves. In the bar form the actions stay on one line.
   */
  variant?: 'row' | 'bar';
  /**
   * What must stay where it was in the page header, such as the sidebar toggle. It sits before the clear
   * button, where the same element sits in the pane TopBar's `start` slot. It is part of the toolbar: arrow
   * keys reach its buttons and links first, and Home goes to the first of them.
   */
  start?: ReactNode;
};

/**
 * A toolbar that takes the filter row's place (`row`) or the page header's place (`bar`) while items are
 * selected: a clear button and the count at the start, the bulk actions at the far end, in the box of
 * the bar it replaces. Arrow keys move between the `start` slot, the clear button and the actions; Home
 * and End go to the first and last.
 */
export function SelectionBar({
  count,
  onClear,
  children,
  label = 'Selection',
  countLabel = 'selected',
  clearLabel = 'Clear selection',
  variant = 'row',
  start,
  className,
  onKeyDown,
  hidden,
  ref,
  ...rest
}: SelectionBarProps) {
  const own = useRef<HTMLDivElement | null>(null);
  const instant = useInstant(!hidden);
  const was = useRef(Boolean(hidden));
  useLayoutEffect(() => {
    if (!own.current || was.current === Boolean(hidden)) return;
    was.current = Boolean(hidden);
    settleBar(own.current, !instant, false);
  }, [hidden, instant]);
  return (
    <div
      {...rest}
      hidden={hidden}
      ref={(element: HTMLDivElement | null) => {
        own.current = element;
        return attachRef(ref, element);
      }}
      role="toolbar"
      aria-label={label}
      aria-orientation="horizontal"
      className={cx(s.root, className)}
      data-variant={variant}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        moveInSelection(event.nativeEvent);
      }}
    >
      {start && <div className={s.start}>{start}</div>}
      <IconButton icon="close" size="sm" label={clearLabel} onClick={onClear} />
      <Text weight="strong" role="status" className={s.count}>
        {count.toLocaleString('en')} {countLabel}
      </Text>
      {children !== undefined && <span className={s.actions}>{children}</span>}
    </div>
  );
}
