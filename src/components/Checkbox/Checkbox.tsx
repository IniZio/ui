import { useImperativeHandle, useLayoutEffect, useRef, type ComponentProps } from 'react';
import { Icon } from '../Icon';
import { cx } from '../../cx';
import s from './Checkbox.module.css';

export type CheckboxProps = Omit<ComponentProps<'input'>, 'type' | 'size'> & {
  /** Shows a dash for a group that is partly checked. The parent clears it when the person toggles. */
  indeterminate?: boolean;
  /** Marks the value as wrong with a boundary in the error colour. */
  invalid?: boolean;
};

/** A native checkbox with a label. className goes to the label, other props to the input, children become the label text. */
export function Checkbox({
  indeterminate = false,
  invalid = false,
  children,
  className,
  ref,
  ...rest
}: CheckboxProps) {
  const input = useRef<HTMLInputElement | null>(null);
  useImperativeHandle(ref, () => input.current as HTMLInputElement);
  useLayoutEffect(() => {
    if (input.current) input.current.indeterminate = indeterminate;
  });
  return (
    <label className={cx(s.root, className)}>
      <span className={s.box}>
        <input
          {...rest}
          ref={input}
          type="checkbox"
          className={s.input}
          data-indeterminate={indeterminate ? '' : undefined}
          aria-invalid={invalid ? true : undefined}
        />
        <span className={s.tick}>
          <Icon name="tick" />
        </span>
        <span className={s.dash}>
          <Icon name="minus" />
        </span>
      </span>
      {children}
    </label>
  );
}
