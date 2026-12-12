import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../../cx';
import { moveInBar } from '../../behaviour/filter';
import s from './FilterBar.module.css';

export type FilterBarProps = Omit<ComponentProps<'div'>, 'aria-label'> & {
  /** Names the toolbar for assistive technology. */
  label: string;
  /** The filter chips, in order. */
  children?: ReactNode;
  /** The action that adds a filter, such as a quiet small Button. It follows the chips. */
  add?: ReactNode;
  /** The control that sets how the filters combine, such as a small Select. It follows the add action. */
  mode?: ReactNode;
  /** How many results the filters leave. It sits at the far end and is announced politely when it changes. */
  count?: number;
  /** The word after the count. */
  countLabel?: string;
};

/**
 * A toolbar row for filter chips, with an add action, a match mode and a result count at the far end.
 * Arrow keys move between the chips and the controls, Home and End go to the first and last. The row
 * wraps when it is narrow.
 */
export function FilterBar({
  label,
  children,
  add,
  mode,
  count,
  countLabel = 'results',
  className,
  onKeyDown,
  ...rest
}: FilterBarProps) {
  return (
    <div
      {...rest}
      role="toolbar"
      aria-label={label}
      aria-orientation="horizontal"
      className={cx(s.root, className)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!event.defaultPrevented) moveInBar(event.nativeEvent);
      }}
    >
      {children}
      {add && <span className={s.add}>{add}</span>}
      {mode && <span className={s.mode}>{mode}</span>}
      {count !== undefined && (
        <span className={s.count} aria-live="polite">
          <span className={s.figure}>{count}</span> {countLabel}
        </span>
      )}
    </div>
  );
}
