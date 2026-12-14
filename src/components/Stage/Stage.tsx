import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import s from './Stage.module.css';

export type StageProps = ComponentProps<'div'> & {
  /** How the stage holds its sheets. `page` centres a document page, 760px at most, 32px under the top. `fill` frames the sheets 8px in from every side, for a build in an iframe or an editor, and sets several side by side. */
  measure: 'page' | 'fill';
};

/** The well a viewer puts its content on, one step under `--os-well`. It holds raised sheets. Below 640px wide the sheets meet its edges with no corner or shadow. */
export function Stage({ measure, className, ...rest }: StageProps) {
  return <div {...rest} className={cx(s.root, className)} data-measure={measure} />;
}

export type StageSheetProps = ComponentProps<'div'>;

/** A raised sheet on a Stage: the pane paper, the sheet shadow and corner. In a `fill` stage its one child, even an iframe, stretches to the sheet and the corner clips it. */
export function StageSheet({ className, ...rest }: StageSheetProps) {
  return <div {...rest} className={cx(s.sheet, className)} />;
}
