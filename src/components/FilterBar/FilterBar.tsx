import { Children, useEffect, useId, type ComponentProps, type ReactNode } from 'react';
import { cx } from '../../cx';
import { moveInBar } from '../../behaviour/filter';
import { attachSheet } from '../../behaviour/sheet';
import { Button } from '../Button';
import { Icon } from '../Icon';
import s from './FilterBar.module.css';

export type FilterBarProps = Omit<ComponentProps<'div'>, 'aria-label'> & {
  /** Names the toolbar for assistive technology, and titles the sheet the chips open in on a phone. */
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
 * wraps when it is narrow. Below 640px wide the row holds a Filter button with the number of chips
 * (left out when there are none) and the count, and the chips, the add action and the match mode open in a bottom sheet. A tap on the
 * scrim closes the sheet and does not click what is under it.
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
  const sheet = useId();
  const chips = Children.toArray(children).length;
  useEffect(attachSheet, []);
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
      <Button className={s.open} popoverTarget={sheet}>
        <Icon name="funnel" />
        Filter
        {chips > 0 && <span className={s.badge}>{chips}</span>}
      </Button>
      <div className={s.sheet} id={sheet} popover="auto">
        <div className={s.head}>
          <span className={s.title}>{label}</span>
          <Button popoverTarget={sheet} popoverTargetAction="hide">
            Done
          </Button>
        </div>
        {children}
        {add && <span className={s.add}>{add}</span>}
        {mode && <span className={s.mode}>{mode}</span>}
      </div>
      {count !== undefined && (
        <span className={s.count} role="status">
          <span className={s.figure}>{count}</span> {countLabel}
        </span>
      )}
    </div>
  );
}
