import { createElement, useId, type ComponentProps, type ReactNode } from 'react';
import { cx } from '../../cx';
import s from './Section.module.css';

export type SectionProps = Omit<ComponentProps<'section'>, 'title'> & {
  /** The section's title. It names the section for assistive technology. */
  title: ReactNode;
  /** One or two lines under the title that say what the section holds. */
  description?: ReactNode;
  /** A control at the end of the head, such as a Button. */
  actions?: ReactNode;
  /** The heading level of the title, so the page's outline stays right. */
  level?: 2 | 3 | 4;
  /** danger marks a section whose actions destroy data. It tints the frame and the title red. */
  tone?: 'default' | 'danger';
  /** The rows of the section, such as SettingRow elements. They sit on a raised card. */
  children: ReactNode;
};

/**
 * A tinted frame with a title that holds a raised card. The card's corner is the frame's corner less the
 * frame's padding, so the two stay concentric.
 */
export function Section({
  title,
  description,
  actions,
  level = 3,
  tone = 'default',
  children,
  className,
  ...rest
}: SectionProps) {
  const id = useId();
  return (
    <section
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-description` : undefined}
      {...rest}
      className={cx(s.root, className)}
      data-tone={tone}
    >
      <header className={s.head}>
        <div className={s.text}>
          {createElement(`h${level}`, { className: s.title, id: `${id}-title` }, title)}
          {description ? (
            <p className={s.description} id={`${id}-description`}>
              {description}
            </p>
          ) : null}
        </div>
        {actions ? <div className={s.actions}>{actions}</div> : null}
      </header>
      <div className={s.body}>{children}</div>
    </section>
  );
}
