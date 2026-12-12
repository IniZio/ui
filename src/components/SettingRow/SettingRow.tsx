import { cloneElement, useId, type ComponentProps, type ReactElement, type ReactNode } from 'react';
import { cx } from '../../cx';
import { Icon } from '../Icon';
import s from './SettingRow.module.css';

type ControlProps = {
  id?: string;
  disabled?: boolean;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean | 'true' | 'false' | 'grammar' | 'spelling';
};

type SettingRowBase = Omit<ComponentProps<'div'>, 'children' | 'title'> & {
  /** What the setting is called, at the start of the row. */
  label: ReactNode;
  /** One line under the label that says what the setting does. */
  description?: ReactNode;
  /** An error message under the control. It marks the control invalid. */
  error?: ReactNode;
  /** Disables the control and mutes the label. */
  disabled?: boolean;
  /** inline puts the control at the end of the row. stacked puts it under the label at full width. auto is inline, and stacked when the row is narrower than 448px. */
  layout?: 'auto' | 'inline' | 'stacked';
  /** field fixes the control column at 220px, for a text field or a select. auto fits the control, as a switch or a button needs. */
  controlSize?: 'auto' | 'field';
};

export type SettingRowProps = SettingRowBase &
  (
    | {
        group?: false;
        /** The one control, such as an Input, a Select or a Switch with no text. It receives id, aria-describedby, aria-invalid and disabled, and the label is bound to it. */
        children: ReactElement<ControlProps>;
      }
    | {
        /** The control is not one labelable element, such as a segmented Tabs list or a set of buttons. The control column becomes a group named by the label. */
        group: true;
        children: ReactNode;
      }
  );

const flags = (error: ReactNode, disabled: boolean) => ({
  'data-invalid': error ? '' : undefined,
  'data-disabled': disabled ? '' : undefined,
});

type Wiring = { id: string; labelId: string; descriptionId?: string; errorId?: string };

const describedBy = ({ descriptionId, errorId }: Wiring, base?: string) =>
  [base, descriptionId, errorId].filter(Boolean).join(' ') || undefined;

function Heading({
  group,
  label,
  description,
  wiring,
}: {
  group: boolean;
  label: ReactNode;
  description: ReactNode;
  wiring: Wiring;
}) {
  return (
    <div className={s.text}>
      {group ? (
        <span className={s.label} id={wiring.labelId}>
          {label}
        </span>
      ) : (
        <label className={s.label} htmlFor={wiring.id}>
          {label}
        </label>
      )}
      {description ? (
        <p className={s.description} id={wiring.descriptionId}>
          {description}
        </p>
      ) : null}
    </div>
  );
}

function Slot({
  control,
  disabled,
  error,
  wiring,
  children,
}: {
  control: ReactElement<ControlProps> | undefined;
  disabled: boolean;
  error: ReactNode;
  wiring: Wiring;
  children: ReactNode;
}) {
  const group = control === undefined;
  const wired = control
    ? cloneElement(control, {
        id: wiring.id,
        disabled: disabled || control.props.disabled,
        'aria-describedby': describedBy(wiring, control.props['aria-describedby']),
        'aria-invalid': error ? true : control.props['aria-invalid'],
      })
    : children;
  return (
    <div className={s.control}>
      {group ? (
        <div
          className={s.group}
          role="group"
          aria-labelledby={wiring.labelId}
          aria-describedby={describedBy(wiring)}
          aria-disabled={disabled ? true : undefined}
        >
          {wired}
        </div>
      ) : (
        wired
      )}
      {error ? (
        <p className={s.error} id={wiring.errorId}>
          <Icon name="circle-alert" />
          {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * One setting on a line: the label and a one-line description at the start, one control at the end, and an
 * error message under the control. Rows in a Section are split by a hairline.
 */
export function SettingRow({
  label,
  description,
  error,
  disabled = false,
  layout = 'auto',
  controlSize = 'auto',
  group,
  children,
  className,
  ...rest
}: SettingRowProps) {
  const auto = useId();
  const control = group ? undefined : children;
  const id = control?.props.id ?? auto;
  const wiring: Wiring = {
    id,
    labelId: `${id}-label`,
    descriptionId: description ? `${id}-description` : undefined,
    errorId: error ? `${id}-error` : undefined,
  };
  return (
    <div
      {...rest}
      {...flags(error, disabled)}
      className={cx(s.root, className)}
      data-layout={layout}
      data-control={controlSize}
    >
      <div className={s.row}>
        <Heading group={Boolean(group)} label={label} description={description} wiring={wiring} />
        <Slot control={control} disabled={disabled} error={error} wiring={wiring}>
          {children}
        </Slot>
      </div>
    </div>
  );
}
