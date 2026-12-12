import { useState, type ComponentProps } from 'react';
import { cx } from '../../cx';
import s from './ToggleChips.module.css';

export type ToggleChipsProps = ComponentProps<'div'> & {
  /** Names the group, such as "Display properties". */
  'aria-label': string;
};

/** A recessed well of toggle chips in three equal columns, for picking which of several things show. Each chip is its own tab stop. */
export function ToggleChips({ className, ...rest }: ToggleChipsProps) {
  return <div {...rest} role="group" className={cx(s.root, className)} />;
}

export type ToggleChipProps = Omit<ComponentProps<'button'>, 'children' | 'onChange'> & {
  /** The label. */
  children: string;
  /** Whether the chip is on, for a controlled chip. */
  pressed?: boolean;
  /** Whether the chip starts on, for an uncontrolled chip. */
  defaultPressed?: boolean;
  /** Called with the next state when the chip is pressed. */
  onPressedChange?: (pressed: boolean) => void;
};

/** A chip that is on or off. On is the flat selected tint with ink text, off is muted text on the well. Space and Enter toggle it. */
export function ToggleChip({
  pressed,
  defaultPressed = false,
  onPressedChange,
  className,
  onClick,
  ...rest
}: ToggleChipProps) {
  const [own, setOwn] = useState(defaultPressed);
  const on = pressed ?? own;
  return (
    <button
      type="button"
      {...rest}
      className={cx(s.chip, className)}
      aria-pressed={on}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (pressed === undefined) setOwn(!on);
        onPressedChange?.(!on);
      }}
    />
  );
}
