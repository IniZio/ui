import type { ComponentProps, ReactNode } from 'react';
import s from './PageHead.module.css';

export type PageHeadProps = Omit<ComponentProps<'div'>, 'title' | 'children'> & {
  /** The page title. One per page. */
  title: ReactNode;
  /** Muted line that shares the title's baseline. */
  subtitle?: ReactNode;
  /** Buttons for the page, set as a toolbar at the right edge. */
  actions?: ReactNode;
};

/** The 28px page title with its subtitle on one baseline and the page actions on the right. */
export function PageHead({ title, subtitle, actions, ...rest }: PageHeadProps) {
  return (
    <div {...rest} className={s.root}>
      <h1 className={s.title}>{title}</h1>
      {subtitle && <p className={s.subtitle}>{subtitle}</p>}
      {actions && (
        <div className={s.actions} data-toolbar="">
          {actions}
        </div>
      )}
    </div>
  );
}
