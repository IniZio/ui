import type { ComponentProps, ReactNode, Ref } from 'react';
import { cx } from '../../cx';
import s from './PageHead.module.css';

export type PageHeadProps = Omit<ComponentProps<'div'>, 'title' | 'children'> & {
  /** The page title. One per page. */
  title: ReactNode;
  /** Reaches the h1, so a router can move focus to it after navigation. The h1 takes focus from code, not from the Tab key. */
  titleRef?: Ref<HTMLHeadingElement>;
  /** A short muted note on the title's baseline, such as a count or a scope. One line; a long one is cut with an ellipsis. */
  subtitle?: ReactNode;
  /** A muted paragraph under the title that says what the page is for. It breaks at 72ch. */
  description?: ReactNode;
  /** Buttons for the page, set as a toolbar at the right edge. Below 640px wide they go under the text when they do not fit beside the title. */
  actions?: ReactNode;
  /** start sets the title at the left. center sets it in the middle, for a greeting. */
  align?: 'start' | 'center';
  /** Hides the head below 640px wide, where the app bar already names the page. The title stays in the accessibility tree. */
  hideOnPhone?: boolean;
};

/** The page title, 18px or 22px in a serif title face, with a one-line subtitle on its baseline, an optional description under it, and the page actions on the right. */
export function PageHead({
  title,
  titleRef,
  subtitle,
  description,
  actions,
  align = 'start',
  hideOnPhone = false,
  className,
  ...rest
}: PageHeadProps) {
  return (
    <div
      {...rest}
      className={cx(s.root, className)}
      data-align={align === 'center' ? 'center' : undefined}
      data-phone={hideOnPhone ? 'hidden' : undefined}
    >
      <div>
        <h1 ref={titleRef} tabIndex={-1} className={s.title}>
          {title}
        </h1>
        {subtitle && <p className={s.subtitle}>{subtitle}</p>}
        {description && <p className={s.description}>{description}</p>}
      </div>
      {actions && (
        <div className={s.actions} data-toolbar="">
          {actions}
        </div>
      )}
    </div>
  );
}
