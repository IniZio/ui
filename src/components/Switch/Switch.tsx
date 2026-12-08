import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import s from './Switch.module.css';

export type SwitchProps = Omit<ComponentProps<'input'>, 'type' | 'size' | 'role'>;

/** A native checkbox with the switch role, drawn as a track and a square thumb. className goes to the label, other props to the input. Children become the label text. */
export function Switch({ children, className, ...rest }: SwitchProps) {
  return (
    <label className={cx(s.root, className)}>
      <span className={s.track}>
        <input {...rest} type="checkbox" role="switch" className={s.input} />
        <span className={s.thumb} />
      </span>
      {children}
    </label>
  );
}
