import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../../cx';
import { renderGlyph, type GlyphSlot } from '../../glyph-slot';
import { Button } from '../Button/Button';
import s from './ErrorState.module.css';

type Retry =
  | { onRetry?: undefined; retryLabel?: undefined; retrying?: undefined }
  | {
      /** Called when the person presses the retry button. Without it no retry button shows. */
      onRetry: () => void;
      /** Label of the retry button. */
      retryLabel?: string;
      /** A retry is running. The button shows busy and ignores presses until it ends. */
      retrying?: boolean;
    };

export type ErrorStateProps = Omit<ComponentProps<'div'>, 'title' | 'children'> &
  Retry & {
    /** What went wrong, in a few words. */
    title: ReactNode;
    /** One sentence on what the person can do. */
    text?: ReactNode;
    /** What the machine reported, such as an error code or a request id. Shown in mono. */
    detail?: ReactNode;
    /** The glyph above the title: a package glyph name, or any node, which is placed as it is. */
    glyph?: GlyphSlot;
    /** Your own action, such as a link to a status page, shown after the retry button or alone. */
    action?: ReactNode;
    /** Level of the title heading, so the page outline stays in order. */
    headingLevel?: 1 | 2 | 3 | 4;
  };

/** Says that loading or saving failed, shows what the machine reported, and offers a retry, an action of your own, or both. */
export function ErrorState({
  title,
  text,
  detail,
  onRetry,
  retryLabel = 'Retry',
  retrying = false,
  action,
  glyph = 'status-bad',
  headingLevel = 3,
  role = 'alert',
  className,
  ...rest
}: ErrorStateProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <div {...rest} role={role} className={cx(s.root, className)}>
      {renderGlyph(glyph)}
      <Heading className={s.title}>{title}</Heading>
      {text ? <p className={s.text}>{text}</p> : null}
      {detail ? <pre className={s.detail}>{detail}</pre> : null}
      {onRetry || action ? (
        <div className={s.action}>
          {onRetry ? (
            <Button busy={retrying} onClick={onRetry}>
              {retryLabel}
            </Button>
          ) : null}
          {action}
        </div>
      ) : null}
    </div>
  );
}
