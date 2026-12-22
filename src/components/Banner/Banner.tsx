import {
  cloneElement,
  isValidElement,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { attachRef } from '../../attach-ref';
import { settleBar } from '../../behaviour/fold';
import { useInstant } from '../../motion';
import { Icon, type GlyphName } from '../Icon/Icon';
import { cx } from '../../cx';
import s from './Banner.module.css';

export type BannerTone = 'warn' | 'bad' | 'info' | 'ok';

const GLYPH = {
  warn: 'circle-alert',
  bad: 'status-bad',
  info: 'circle-dot',
  ok: 'status-ok',
} as const satisfies Record<BannerTone, GlyphName>;

export type BannerProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** What the banner reports. Sets the glyph shape and colour, and the band tone for warn. */
  tone?: BannerTone;
  /** The message, in one or two lines. */
  children: ReactNode;
  /** A link or button after the message, such as a Review link. An element gets the action's class. */
  action?: ReactNode;
};

/** The package renders the action, so it carries the package class and the package look. */
const actionOf = (action: ReactNode) =>
  isValidElement<{ className?: string }>(action)
    ? cloneElement(action, { className: cx(s.link, action.props.className) })
    : action;

/** A full-width band that reports one state of the page. A bad banner is announced as an alert. */
export function Banner({
  tone = 'info',
  action,
  role,
  children,
  className,
  hidden,
  ref,
  ...rest
}: BannerProps) {
  const own = useRef<HTMLDivElement | null>(null);
  const instant = useInstant(!hidden);
  const was = useRef(Boolean(hidden));
  useLayoutEffect(() => {
    if (!own.current || was.current === Boolean(hidden)) return;
    was.current = Boolean(hidden);
    settleBar(own.current, !instant, true);
  }, [hidden, instant]);
  return (
    <div
      {...rest}
      hidden={hidden}
      ref={(element: HTMLDivElement | null) => {
        own.current = element;
        return attachRef(ref, element);
      }}
      role={role ?? (tone === 'bad' ? 'alert' : 'status')}
      className={cx(s.root, className)}
      data-tone={tone}
    >
      <Icon name={GLYPH[tone]} />
      <span className={s.text}>{children}</span>
      {action ? <span className={s.action}>{actionOf(action)}</span> : null}
    </div>
  );
}
