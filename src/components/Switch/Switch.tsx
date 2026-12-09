import { useId, type ComponentProps, type ReactNode } from 'react';
import { cx } from '../../cx';
import s from './Switch.module.css';

export type SwitchProps = Omit<ComponentProps<'input'>, 'type' | 'size' | 'role'> & {
  /** Muted small text under the label. The track lines up with the first line, and a screen reader reads it as the description. */
  description?: ReactNode;
};

/** A native checkbox with the switch role, drawn as a track and a square thumb. className goes to the label, other props to the input. Children become the label text. */
export function Switch({ description, children, className, ...rest }: SwitchProps) {
  const descriptionId = useId();
  return (
    <label className={cx(s.root, className)} data-description={description ? '' : undefined}>
      <span className={s.track}>
        <input
          {...rest}
          type="checkbox"
          role="switch"
          className={s.input}
          aria-describedby={description ? descriptionId : rest['aria-describedby']}
        />
        <span className={s.thumb} />
      </span>
      {description ? (
        <span className={s.text}>
          <span>{children}</span>
          <span className={s.description} id={descriptionId}>
            {description}
          </span>
        </span>
      ) : (
        children
      )}
    </label>
  );
}
