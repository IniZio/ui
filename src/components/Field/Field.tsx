import { cloneElement, useId, type ComponentProps, type ReactElement, type ReactNode } from 'react';
import { cx } from '../../cx';
import s from './Field.module.css';

type ControlProps = {
  id?: string;
  disabled?: boolean;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean | 'true' | 'false' | 'grammar' | 'spelling';
};

export type FieldProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** Text of the label, in the left column. */
  label: ReactNode;
  /** Muted hint under the control. */
  help?: ReactNode;
  /** Error message under the control. Marks the control invalid and turns the boundary red. */
  error?: ReactNode;
  /** Disables the control and dims the label. */
  disabled?: boolean;
  /** The one control to label, such as an Input or Textarea. It receives id, aria-describedby and aria-invalid. */
  children: ReactElement<ControlProps>;
};

/** Wraps one control with a label, help text and an error message, and wires them together. */
export function Field({
  label,
  help,
  error,
  disabled = false,
  children,
  className,
  ...rest
}: FieldProps) {
  const auto = useId();
  const controlId = children.props.id ?? auto;
  const helpId = `${controlId}-help`;
  const errorId = `${controlId}-error`;
  const describedBy = [
    children.props['aria-describedby'],
    help ? helpId : undefined,
    error ? errorId : undefined,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <div
      {...rest}
      className={cx(s.root, className)}
      data-invalid={error ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
    >
      <label className={s.label} htmlFor={controlId}>
        {label}
      </label>
      {cloneElement(children, {
        id: controlId,
        disabled: disabled || children.props.disabled,
        'aria-describedby': describedBy || undefined,
        'aria-invalid': error ? true : children.props['aria-invalid'],
      })}
      {help ? (
        <p className={s.help} id={helpId}>
          {help}
        </p>
      ) : null}
      {error ? (
        <p className={s.error} id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
