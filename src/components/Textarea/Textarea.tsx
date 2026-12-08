import type { ComponentProps } from 'react';
import s from './Textarea.module.css';

export type TextareaProps = ComponentProps<'textarea'> & {
  /** Marks the value as wrong: a `--os-bad` boundary. Field adds the message. */
  invalid?: boolean;
};

/** Multi-line text entry. Renders a native textarea with the same shape as Input. */
export function Textarea({ invalid = false, ...rest }: TextareaProps) {
  return (
    <textarea
      {...rest}
      className={s.root}
      data-invalid={invalid ? '' : undefined}
      aria-invalid={invalid ? true : rest['aria-invalid']}
    />
  );
}
