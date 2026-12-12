import { cloneElement, useId, type HTMLAttributes, type ReactElement, type ReactNode } from 'react';
import { cx } from '../../cx';
import { Icon } from '../Icon';
import s from './Field.module.css';

type ControlProps = {
  id?: string;
  disabled?: boolean;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean | 'true' | 'false' | 'grammar' | 'spelling';
};

type FieldBase = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
  /** Text of the label, in the left column. */
  label: ReactNode;
  /** Muted hint under the control. */
  help?: ReactNode;
  /** Error message under the control. Marks the control invalid and turns the boundary red. */
  error?: ReactNode;
  /** Disables the control and dims the label. */
  disabled?: boolean;
};

export type FieldProps = FieldBase &
  (
    | {
        group?: false;
        /** The one control to label, such as an Input or Textarea. It receives id, aria-describedby and aria-invalid. */
        children: ReactElement<ControlProps>;
      }
    | {
        /** Labels several controls as one group, such as a set of checkboxes. The field is a fieldset and the label is its legend. */
        group: true;
        /** The controls of the group, stacked in the second column. Each keeps its own label. */
        children: ReactNode;
      }
  );

type Messages = { help: ReactNode; error: ReactNode; helpId: string; errorId: string };

function Notes({ help, error, helpId, errorId }: Messages) {
  return (
    <>
      {help ? (
        <p className={s.help} id={helpId}>
          {help}
        </p>
      ) : null}
      {error ? (
        <p className={s.error} id={errorId}>
          <Icon name="circle-alert" />
          {error}
        </p>
      ) : null}
    </>
  );
}

const describe = (base: string | undefined, { help, error, helpId, errorId }: Messages) =>
  [base, help ? helpId : undefined, error ? errorId : undefined].filter(Boolean).join(' ') ||
  undefined;

const flags = (error: ReactNode, disabled: boolean) => ({
  'data-invalid': error ? '' : undefined,
  'data-disabled': disabled ? '' : undefined,
});

/** Wraps one control, or a group of controls, with a label, help text and an error message, and wires them together. */
export function Field({
  label,
  help,
  error,
  disabled = false,
  group,
  children,
  className,
  ...rest
}: FieldProps) {
  const auto = useId();
  const control = group ? undefined : children;
  const id = control?.props.id ?? auto;
  const notes = { help, error, helpId: `${id}-help`, errorId: `${id}-error` };
  if (group) {
    return (
      <fieldset
        {...rest}
        {...flags(error, disabled)}
        className={cx(s.root, className)}
        data-group=""
        disabled={disabled}
        aria-describedby={describe(rest['aria-describedby'], notes)}
      >
        <legend className={s.label}>{label}</legend>
        <div className={s.group}>{children}</div>
        <Notes {...notes} />
      </fieldset>
    );
  }
  return (
    <div {...rest} {...flags(error, disabled)} className={cx(s.root, className)}>
      <label className={s.label} htmlFor={id}>
        {label}
      </label>
      {cloneElement(children, {
        id,
        disabled: disabled || children.props.disabled,
        'aria-describedby': describe(children.props['aria-describedby'], notes),
        'aria-invalid': error ? true : children.props['aria-invalid'],
      })}
      <Notes {...notes} />
    </div>
  );
}
