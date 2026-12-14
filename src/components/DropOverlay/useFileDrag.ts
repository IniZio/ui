import { useEffect, useState, type RefObject } from 'react';
import { trackFileDrag } from '../../behaviour/drop-overlay';

/**
 * Whether files are being dragged over a target. Only a drag that carries Files counts, so a dragged
 * text selection does not. Pass a ref for a container, which must hold the DropOverlay, or nothing for
 * the whole window. Files can then be dropped on the target, and the drag ends when they do.
 */
export function useFileDrag(target?: RefObject<HTMLElement | null>): boolean {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const node = target ? target.current : document;
    return node ? trackFileDrag(node, setActive) : undefined;
  }, [target]);
  return active;
}
