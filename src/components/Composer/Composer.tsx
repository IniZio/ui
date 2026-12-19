import type { ComponentProps, KeyboardEvent, ReactNode } from 'react';
import { cx } from '../../cx';
import { Kbd } from '../Kbd';
import s from './Composer.module.css';

export type ComposerProps = Omit<ComponentProps<'form'>, 'children' | 'onChange'> & {
  /** Accessible name of the text area. */
  label: string;
  /** Hint shown while the text area is empty. */
  placeholder?: string;
  /** The text, when the parent owns it. */
  value?: string;
  /** The starting text, when the Composer owns it. */
  defaultValue?: string;
  /** Called with every change of the text. */
  onChange?: ComponentProps<'textarea'>['onChange'];
  /** The name the text takes in the form data. */
  name?: string;
  /** Dims the box and stops typing. In the inline variant the placeholder then wraps, so a reason shows in full. */
  disabled?: boolean;
  /** Controls at the start of the foot row, such as a Select, Badges or quiet buttons. */
  start?: ReactNode;
  /** Controls at the end of the foot row, usually the primary button. Give it type submit. The slot shrinks when the row is full, but a control inside it truncates only if it can shrink itself: give it min-width 0 and an ellipsis label. */
  end?: ReactNode;
  /** Hero is the large box a home screen opens with: rounder than a sheet, raised on a soft shadow that lifts while focus is inside. Inline is one row for a reply: the text area and the foot controls share a row of control height, or of hit height under a finger, and the controls move under the text area below 320px. */
  variant?: 'default' | 'hero' | 'inline';
  /** One muted line at the start of the foot row, such as a fixed promise about what the action does. It wraps under the controls on a phone. */
  note?: ReactNode;
  /** Shows the keys that submit, as a Kbd hint before the end slot. */
  hint?: boolean;
  /** Docks the box to the bottom edge of the window, above the safe area, below 640px wide. The page scrolls under it. */
  dock?: boolean;
};

const SUBMIT = 'Control+Enter Meta+Enter';

function submitOnChord(event: KeyboardEvent<HTMLTextAreaElement>) {
  if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return;
  if (event.nativeEvent.isComposing || event.defaultPrevented) return;
  event.preventDefault();
  event.currentTarget.form?.requestSubmit();
}

/** The prompt box: one sheet with a text area that grows with its text, and a foot row for controls. The inline variant puts both on one row. Ctrl or Cmd with Enter submits the form. */
export function Composer({
  label,
  placeholder,
  value,
  defaultValue,
  onChange,
  name,
  disabled = false,
  start,
  end,
  hint = false,
  variant = 'default',
  note,
  dock = false,
  className,
  ...rest
}: ComposerProps) {
  return (
    <form
      {...rest}
      className={cx(s.root, className)}
      data-disabled={disabled ? '' : undefined}
      data-dock={dock ? '' : undefined}
      data-variant={variant === 'default' ? undefined : variant}
      data-note={note ? '' : undefined}
    >
      <textarea
        className={s.input}
        aria-label={label}
        aria-keyshortcuts={SUBMIT}
        placeholder={placeholder}
        value={value}
        defaultValue={defaultValue}
        onChange={onChange}
        onKeyDown={submitOnChord}
        name={name}
        disabled={disabled}
      />
      <div className={s.foot}>
        <div className={s.start} data-toolbar="">
          {start}
        </div>
        {note ? <span className={s.note}>{note}</span> : null}
        {hint ? (
          <span className={s.hint} aria-hidden="true">
            <Kbd>Ctrl</Kbd>
            <Kbd>⏎</Kbd>
            <span className={s.send}>to send</span>
          </span>
        ) : null}
        <div className={s.end} data-toolbar="">
          {end}
        </div>
      </div>
    </form>
  );
}
