import { isValidElement, type ComponentProps, type ReactNode } from 'react';
import { cx } from '../../cx';
import s from './InputGroup.module.css';

export type InputGroupProps = Omit<ComponentProps<'input'>, 'size'> & {
  /** Control height, 28px at md and 26px at sm. */
  size?: 'sm' | 'md';
  /** Marks the value as wrong: a `--os-bad` boundary. Field adds the message. */
  invalid?: boolean;
  /** Before the text, inside the boundary: a glyph, or text such as an address prefix. */
  start?: ReactNode;
  /** After the text, inside the boundary: a Kbd hint or a glyph. */
  end?: ReactNode;
};

/** A field with something inside its boundary: a search glyph, an address prefix or a key hint. className goes to the wrapper, other props to the input. */
export function InputGroup({
  size = 'md',
  invalid = false,
  start,
  end,
  className,
  disabled,
  ...rest
}: InputGroupProps) {
  const wrong = invalid || rest['aria-invalid'] === true || rest['aria-invalid'] === 'true';
  return (
    <span
      className={cx(s.root, className)}
      data-size={size}
      data-invalid={wrong ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      aria-disabled={disabled ? true : undefined}
    >
      {start ? (
        <span className={s.start} data-text={isValidElement(start) ? undefined : ''}>
          {start}
        </span>
      ) : null}
      <input
        {...rest}
        className={s.control}
        disabled={disabled}
        aria-invalid={wrong ? true : undefined}
      />
      {end ? <span className={s.end}>{end}</span> : null}
    </span>
  );
}
