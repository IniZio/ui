import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import s from './Provenance.module.css';

export type ProvenanceProps = Omit<ComponentProps<'span'>, 'children'> & {
  /** Where it came from, in words, such as "via MCP" or "uploaded". Left out, the source stands alone with no dot. */
  label?: string;
  /** The origin, shown in the mono face after a middle dot. Left out, the label stands alone. */
  source?: string;
  /** Draws a middle dot before the line, for a line that follows a name on the same row. */
  leadingDot?: boolean;
  /** Makes the source a link. Needs a source. */
  href?: string;
};

/** One muted line that says where something came from. It truncates with an ellipsis and never wraps. */
export function Provenance({
  label,
  source,
  href,
  leadingDot = false,
  className,
  ...rest
}: ProvenanceProps) {
  const dot = (
    <span className={s.sep} aria-hidden="true">
      ·
    </span>
  );
  return (
    <span {...rest} className={cx(s.root, className)}>
      {leadingDot && dot}
      {label}
      {source !== undefined && (
        <>
          {label !== undefined && dot}
          {href !== undefined ? (
            <a className={s.source} href={href}>
              {source}
            </a>
          ) : (
            <span className={s.source}>{source}</span>
          )}
        </>
      )}
    </span>
  );
}
