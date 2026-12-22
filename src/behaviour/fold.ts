/** Names a fold's height tween, so a second press finds the one still running. */
const FOLD = 'os-fold';

const ms = (time: string) => parseFloat(time) * (time.trim().endsWith('ms') ? 1 : 1000) || 0;

/**
 * Runs flip, which opens or closes region, at once. When moves is true and motion is allowed, region's
 * height then tweens from where it was to where flip left it, over --os-dur-fold opening and
 * --os-dur-fold-exit closing. While it tweens it clips and holds --os-fold, which a part's CSS reads so a
 * closed fold stays in view as it shuts: the region's shown display when flip changes its display, else
 * visible, for a details' content. Nothing waits on the tween, and it leaves no style behind. A call
 * with moves false stops a running tween, so a key lands the fold at once.
 */
export function fold(region: HTMLElement, flip: () => void, moves: boolean): void {
  const from = region.getBoundingClientRect().height;
  const shown = getComputedStyle(region).display;
  for (const run of region.getAnimations()) if (run.id === FOLD) run.cancel();
  flip();
  if (!moves || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const style = getComputedStyle(region);
  const to = region.getBoundingClientRect().height;
  if (to === from) return;
  let hold = 'visible';
  if (style.display !== shown) hold = style.display === 'none' ? shown : style.display;
  region.animate(
    {
      height: [`${from}px`, `${to}px`],
      boxSizing: ['border-box', 'border-box'],
      overflow: ['clip', 'clip'],
      '--os-fold': [hold, hold],
    },
    {
      id: FOLD,
      duration: ms(style.getPropertyValue(to > from ? '--os-dur-fold' : '--os-dur-fold-exit')),
      easing: style.getPropertyValue('--os-ease-out').trim() || 'ease-out',
    },
  );
}
