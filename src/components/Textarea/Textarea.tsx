import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import s from './Textarea.module.css';

/** The most lines an auto-growing text area can be capped at. */
const MAX_ROWS_LIMIT = 12;
const DEFAULT_MAX_ROWS = 8;

export type TextareaProps = ComponentProps<'textarea'> & {
  /** Marks the value as wrong: a `--os-bad` boundary. Field adds the message. */
  invalid?: boolean;
  /** Grows with its text from one line up to `maxRows`, then scrolls. The resize handle goes, since the text sets the height. */
  autoGrow?: boolean;
  /** With `autoGrow`, the most lines to grow to, a whole number from 1 to 12. Defaults to 8. */
  maxRows?: number;
  /** Draws no fill or ring until it has focus, for an editor that fills a sheet. The focus ring and an invalid ring still show. */
  bare?: boolean;
};

/** Multi-line text entry. Renders a native textarea with the same shape as Input. */
export function Textarea({
  invalid = false,
  autoGrow = false,
  maxRows = DEFAULT_MAX_ROWS,
  bare = false,
  className,
  ...rest
}: TextareaProps) {
  if (autoGrow && !(Number.isInteger(maxRows) && maxRows >= 1 && maxRows <= MAX_ROWS_LIMIT)) {
    throw new RangeError(
      `Textarea maxRows must be a whole number from 1 to ${MAX_ROWS_LIMIT}, got ${maxRows}`,
    );
  }
  return (
    <textarea
      {...rest}
      className={cx(s.root, className)}
      data-invalid={invalid ? '' : undefined}
      data-auto-grow={autoGrow ? '' : undefined}
      data-max-rows={autoGrow ? maxRows : undefined}
      data-bare={bare ? '' : undefined}
      aria-invalid={invalid ? true : rest['aria-invalid']}
    />
  );
}
