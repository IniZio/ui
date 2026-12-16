import { useId, type ComponentProps, type ReactNode } from 'react';
import { cx } from '../../cx';
import s from './Panel.module.css';

type PanelBase = Omit<ComponentProps<'section'>, 'title'> & {
  /** A row under the body, such as a pager. */
  foot?: ReactNode;
  /** The panel body. */
  children: ReactNode;
  /** A section opens on the window under one rule. A well is also one tone step from the window. A terminal is a dark well for command output that stays dark in both colour schemes. Its body is in the mono face, scrolls, and can be focused to scroll by key. */
  variant?: 'section' | 'well' | 'terminal';
  /** Level of the title heading, so the page outline stays in order. */
  headingLevel?: 2 | 3 | 4;
};

export type PanelProps = PanelBase &
  (
    | {
        /** Section heading in the head. Names the panel for assistive technology. */
        title: ReactNode;
        /** Controls at the right of the head, such as buttons. They sit in a toolbar. */
        actions?: ReactNode;
      }
    | {
        /** Leave the title out for a panel with no title bar, and name it with aria-label. */
        title?: undefined;
        actions?: undefined;
        'aria-label': string;
      }
  );

/** An open region under one top rule, with a head, a body and an optional foot. It draws no box. */
export function Panel({
  title,
  actions,
  foot,
  children,
  variant = 'section',
  headingLevel = 2,
  className,
  ...rest
}: PanelProps) {
  const titleId = useId();
  const Heading = `h${headingLevel}` as const;
  return (
    <section
      {...rest}
      className={cx(s.root, className)}
      data-variant={variant}
      aria-labelledby={title ? titleId : undefined}
    >
      {title ? (
        <div className={s.head}>
          <Heading className={s.title} id={titleId}>
            {title}
          </Heading>
          {actions ? (
            <div className={s.actions} data-toolbar="">
              {actions}
            </div>
          ) : null}
        </div>
      ) : null}
      <div className={s.body} tabIndex={variant === 'terminal' ? 0 : undefined}>
        {children}
      </div>
      {foot ? <div className={s.foot}>{foot}</div> : null}
    </section>
  );
}
