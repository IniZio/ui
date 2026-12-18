import type { ComponentProps, DragEvent } from 'react';
import { cx } from '../../cx';
import { hasFiles } from '../../behaviour/drop-overlay';
import { renderGlyph, type GlyphSlot } from '../../glyph-slot';
import { VisuallyHidden } from '../VisuallyHidden';
import s from './DropOverlay.module.css';

export type DropOverlayProps = Omit<ComponentProps<'div'>, 'children' | 'onDrop'> & {
  /** Whether files are being dragged over. Controlled: useFileDrag reports it. */
  active: boolean;
  /** What dropping does, such as "Drop to upload to Reports". It is shown and announced politely when the overlay becomes active. */
  label: string;
  /** A secondary muted line under the label, such as "A file with the same name gets a new version". It is announced with the label. */
  description?: string;
  /** The glyph beside the label: a package glyph name, or any node, which is placed as it is. */
  glyph?: GlyphSlot;
  /** Cover the window instead of the positioned container the overlay sits in. */
  fixed?: boolean;
  /** Files dropped on the overlay. Leave it out to handle the drop on the container. */
  onDrop?: (files: File[], event: DragEvent<HTMLDivElement>) => void;
};

/**
 * A near-opaque wash of the page with an inset dashed accent outline over a positioned container, or over the window with
 * fixed, while files are dragged over it. It takes no pointer events while idle. Put it inside the
 * container useFileDrag watches.
 */
export function DropOverlay({
  active,
  label,
  description,
  glyph = 'upload',
  fixed,
  onDrop,
  onDragOver,
  className,
  ...rest
}: DropOverlayProps) {
  return (
    <div
      {...rest}
      className={cx(s.root, className)}
      data-active={active ? '' : undefined}
      data-fixed={fixed ? '' : undefined}
      onDragOver={(event) => {
        onDragOver?.(event);
        if (onDrop && hasFiles(event.nativeEvent)) event.preventDefault();
      }}
      onDrop={(event) => {
        const files = Array.from(event.dataTransfer.files);
        if (!onDrop || files.length === 0) return;
        event.preventDefault();
        onDrop(files, event);
      }}
    >
      <div className={s.frame} aria-hidden="true">
        <div className={s.card}>
          {renderGlyph(glyph)}
          <span className={s.label}>{label}</span>
          {description && <span className={s.description}>{description}</span>}
        </div>
      </div>
      <VisuallyHidden className={s.status} role="status" aria-live="polite">
        {active ? (description ? `${label}. ${description}` : label) : null}
      </VisuallyHidden>
    </div>
  );
}
