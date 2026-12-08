import type { ComponentProps } from 'react';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { cx } from '../../cx';
import s from './Pager.module.css';

export type PagerProps = Omit<ComponentProps<'nav'>, 'children'> & {
  /** Range text, such as "1-6 of 24". */
  label: string;
  /** Whether a page exists before this one. Disables Previous when false. */
  hasPrevious?: boolean;
  /** Whether a page exists after this one. Disables Next when false. */
  hasNext?: boolean;
  /** Called when Previous is pressed. */
  onPrevious?: () => void;
  /** Called when Next is pressed. */
  onNext?: () => void;
};

/** A range label on the left and Previous and Next buttons on the right. */
export function Pager({
  label,
  hasPrevious = true,
  hasNext = true,
  onPrevious,
  onNext,
  className,
  ...rest
}: PagerProps) {
  return (
    <nav aria-label="Pagination" {...rest} className={cx(s.root, className)}>
      <span className={s.label}>{label}</span>
      <Button size="sm" disabled={!hasPrevious} onClick={onPrevious}>
        <Icon name="chevron-left" />
        Previous
      </Button>
      <Button size="sm" disabled={!hasNext} onClick={onNext}>
        Next
        <Icon name="chevron-right" />
      </Button>
    </nav>
  );
}
