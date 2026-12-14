import type { ComponentProps, ReactNode } from 'react';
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
};

/**
 * A toolbar row that takes the filter row's place while items are selected: a clear button and the
 * count at the start, the bulk actions at the far end, at the filter row's height under its hairline.
 * Arrow keys move between the clear button and the actions; Home and End go to the first and last.
 */
export function SelectionBar({
  count,
  onClear,
  children,
  label = 'Selection',
  countLabel = 'selected',
  clearLabel = 'Clear selection',
  className,
  onKeyDown,
  ...rest
}: SelectionBarProps) {
  return (
    <div
      {...rest}
      role="toolbar"
      aria-label={label}
      aria-orientation="horizontal"
      className={cx(s.root, className)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        moveInSelection(event.nativeEvent);
      }}
    >
      <IconButton icon="close" size="sm" label={clearLabel} onClick={onClear} />
      <Text weight="strong" role="status" className={s.count}>
        {count} {countLabel}
      </Text>
      {children !== undefined && <span className={s.actions}>{children}</span>}
    </div>
  );
}
