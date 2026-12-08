import type { ComponentProps, ReactNode } from 'react';
import { Icon, type GlyphName } from '../Icon/Icon';
import { cx } from '../../cx';
import s from './Banner.module.css';

export type BannerTone = 'warn' | 'bad' | 'info' | 'ok';

const GLYPH = {
  warn: 'status-warn',
  bad: 'status-bad',
  info: 'status-info',
  ok: 'status-ok',
} as const satisfies Record<BannerTone, GlyphName>;

export type BannerProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** What the banner reports. Sets the glyph shape and colour, and the band tone for warn. */
  tone?: BannerTone;
  /** The message, in one or two lines. */
  children: ReactNode;
  /** A link or button after the message, such as a Review link. */
  action?: ReactNode;
};

/** A full-width band that reports one state of the page. A bad banner is announced as an alert. */
export function Banner({ tone = 'info', action, role, children, className, ...rest }: BannerProps) {
  return (
    <div
      {...rest}
      role={role ?? (tone === 'bad' ? 'alert' : 'status')}
      className={cx(s.root, className)}
      data-tone={tone}
    >
      <Icon name={GLYPH[tone]} />
      <span className={s.text}>{children}</span>
      {action ? <span className={s.action}>{action}</span> : null}
    </div>
  );
}
