import type { ComponentProps } from 'react';
import s from './Switch.module.css';

export type SwitchProps = Omit<ComponentProps<'input'>, 'type' | 'size' | 'role'>;

/** A native checkbox with the switch role, drawn as a track and a square thumb. Children become the label text. */
export function Switch({ children, ...rest }: SwitchProps) {
  return (
    <label className={s.root}>
      <span className={s.track}>
        <input {...rest} type="checkbox" role="switch" className={s.input} />
        <span className={s.thumb} />
      </span>
      {children}
    </label>
  );
}
