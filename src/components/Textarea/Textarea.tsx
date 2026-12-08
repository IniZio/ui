import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import s from './Textarea.module.css';

export type TextareaProps = ComponentProps<'textarea'> & {
  /** Marks the value as wrong: a `--os-bad` boundary. Field adds the message. */
  invalid?: boolean;
};

/** Multi-line text entry. Renders a native textarea with the same shape as Input. */
export function Textarea({ invalid = false, className, ...rest }: TextareaProps) {
  return (
    <textarea
      {...rest}
      className={cx(s.root, className)}
      data-invalid={invalid ? '' : undefined}
      aria-invalid={invalid ? true : rest['aria-invalid']}
    />
  );
}
