import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import { Icon } from '../Icon';
import { VisuallyHidden } from '../VisuallyHidden';
import s from './WorkspaceSwitcher.module.css';

export type WorkspaceSwitcherProps = Omit<ComponentProps<'button'>, 'children'> & {
  /** Name of the workspace that is open. */
  name: string;
  /** The letter in the mark. Defaults to the first letter of the name. */
  initial?: string;
};

/** The button at the top of a sidebar that names the open workspace. Wrap it in a Menu as the trigger to list the others. */
export function WorkspaceSwitcher({
  name,
  initial,
  type = 'button',
  className,
  ...rest
}: WorkspaceSwitcherProps) {
  return (
    <button {...rest} type={type} className={cx(s.root, className)}>
      <span className={s.mark} aria-hidden="true">
        {initial ?? Array.from(name)[0]?.toLocaleUpperCase()}
      </span>
      <span className={s.name}>{name}</span>
      <VisuallyHidden>, switch workspace</VisuallyHidden>
      <Icon name="chevron-up-down" />
    </button>
  );
}
