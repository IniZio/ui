import { useId, type ComponentProps, type ReactNode } from 'react';
import { cx } from '../../cx';
import s from './Switch.module.css';

export type SwitchProps = Omit<ComponentProps<'input'>, 'type' | 'size' | 'role'> & {
  /** Muted small text under the label. The track lines up with the first line, and a screen reader reads it as the description. */
  description?: ReactNode;
  /** Where the track sits. end puts the label first and the track at the end of the row, which fills the width of its container. A description has the track at the end already. */
  track?: 'start' | 'end';
};

/** A native checkbox with the switch role, drawn as a track and a square thumb. className goes to the label, other props to the input. Children become the label text. */
export function Switch({
  description,
  track = 'start',
  children,
  className,
  ...rest
}: SwitchProps) {
  const descriptionId = useId();
  return (
    <label
      className={cx(s.root, className)}
      data-description={description ? '' : undefined}
      data-track={track === 'end' ? 'end' : undefined}
    >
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
