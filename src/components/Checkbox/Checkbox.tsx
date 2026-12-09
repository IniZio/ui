import {
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { Icon } from '../Icon';
import { cx } from '../../cx';
import s from './Checkbox.module.css';

export type CheckboxProps = Omit<ComponentProps<'input'>, 'type' | 'size'> & {
  /** Shows a dash for a group that is partly checked. The parent clears it when the person toggles. */
  indeterminate?: boolean;
  /** Marks the value as wrong with a boundary in the error colour. */
  invalid?: boolean;
  /** Muted small text under the label. The box lines up with the first line, and a screen reader reads it as the description. */
  description?: ReactNode;
};

/** A native checkbox with a label. className goes to the label, other props to the input, children become the label text. */
export function Checkbox({
  indeterminate = false,
  invalid = false,
  description,
  children,
  className,
  ref,
  ...rest
}: CheckboxProps) {
  const input = useRef<HTMLInputElement | null>(null);
  const descriptionId = useId();
  useImperativeHandle(ref, () => input.current as HTMLInputElement);
  useLayoutEffect(() => {
    if (input.current) input.current.indeterminate = indeterminate;
  });
  return (
    <label className={cx(s.root, className)} data-description={description ? '' : undefined}>
      <span className={s.box}>
        <input
          {...rest}
          ref={input}
          type="checkbox"
          className={s.input}
          data-indeterminate={indeterminate ? '' : undefined}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={description ? descriptionId : rest['aria-describedby']}
        />
        <span className={s.tick}>
          <Icon name="tick" />
        </span>
        <span className={s.dash}>
          <Icon name="minus" />
        </span>
      </span>
      {description ? (
        <span className={s.text}>
          <span>{children}</span>
          <span className={s.description} id={descriptionId}>
            {description}
          </span>
        </span>
      ) : (
        children
      )}
    </label>
  );
}
