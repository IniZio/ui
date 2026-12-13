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
  /** Dims the box and stops typing. */
  disabled?: boolean;
  /** Controls at the start of the foot row, such as a Select, Badges or quiet buttons. */
  start?: ReactNode;
  /** Controls at the end of the foot row, usually the primary button. Give it type submit. */
  end?: ReactNode;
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

/** The prompt box: one sheet with a text area that grows with its text, and a foot row for controls. Ctrl or Cmd with Enter submits the form. */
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
