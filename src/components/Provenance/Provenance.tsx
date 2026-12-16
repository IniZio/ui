import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import s from './Provenance.module.css';

export type ProvenanceProps = Omit<ComponentProps<'span'>, 'children'> & {
  /** Where it came from, in words, such as "via MCP" or "uploaded". */
  label: string;
  /** The origin, shown in the mono face after a middle dot. Left out, the label stands alone. */
  source?: string;
  /** Makes the source a link. Needs a source. */
  href?: string;
};

/** One muted line that says where something came from. It truncates with an ellipsis and never wraps. */
export function Provenance({ label, source, href, className, ...rest }: ProvenanceProps) {
  return (
    <span {...rest} className={cx(s.root, className)}>
      {label}
      {source !== undefined && (
        <>
          <span className={s.sep} aria-hidden="true">
            ·
          </span>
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
