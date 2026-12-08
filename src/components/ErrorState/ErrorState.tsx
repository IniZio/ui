import type { ComponentProps, ReactNode } from 'react';
import { Button } from '../Button/Button';
import { Icon, type GlyphName } from '../Icon/Icon';
import s from './ErrorState.module.css';

export type ErrorStateProps = Omit<ComponentProps<'div'>, 'title' | 'children'> & {
  /** What went wrong, in a few words. */
  title: ReactNode;
  /** One sentence on what the person can do. */
  text?: ReactNode;
  /** What the machine reported, such as an error code or a request id. Shown in mono. */
  detail?: ReactNode;
  /** Called when the person presses the retry button. Without it no retry button shows. */
  onRetry?: () => void;
  /** Label of the retry button. */
  retryLabel?: string;
  /** The glyph above the title. */
  glyph?: GlyphName;
  /** Level of the title heading, so the page outline stays in order. */
  headingLevel?: 2 | 3 | 4;
};

/** Says that loading or saving failed, shows what the machine reported, and offers a retry. */
export function ErrorState({
  title,
  text,
  detail,
  onRetry,
  retryLabel = 'Retry',
  glyph = 'status-bad',
  headingLevel = 3,
  role = 'alert',
  ...rest
}: ErrorStateProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <div {...rest} role={role} className={s.root}>
      <Icon name={glyph} />
      <Heading className={s.title}>{title}</Heading>
      {text ? <p className={s.text}>{text}</p> : null}
      {detail ? <pre className={s.detail}>{detail}</pre> : null}
      {onRetry ? (
        <div className={s.action}>
          <Button onClick={onRetry}>{retryLabel}</Button>
        </div>
      ) : null}
    </div>
  );
}
