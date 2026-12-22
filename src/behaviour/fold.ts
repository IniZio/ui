/** Names a fold's or a bar's motion, so the next change finds the one still running. */
const FOLD = 'os-fold';
/** How far a bar sits below its place as it arrives and as it leaves. */
const DROP = 8;
/** The display a bar holds while it leaves. Every bar lays out as a flex row. */
const BAR_SHOWN = 'flex';

const ms = (time: string) => parseFloat(time) * (time.trim().endsWith('ms') ? 1 : 1000) || 0;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** One keyframe of a fold or a bar. A field left out keeps the part's own value. */
export type Pose = {
  /** The border-box height in px. The part clips while its height runs. */
  height?: number;
  opacity?: number;
  /** How far below its place in the flow it sits, in px. */
  drop?: number;
  /** Its block-end margin in px. A bar that floats out holds no room with its height taken off. */
  margin?: number;
};

/**
 * Plays poses on el as evenly spaced steps, each over --os-dur-fold when opens, else --os-dur-fold-exit,
 * on --os-ease-out. hold is the value of --os-fold throughout, which a part's CSS reads so a closed part
 * stays in view while it moves. Nothing waits on it, and it leaves no style behind.
 */
function play(el: HTMLElement, poses: Pose[], opens: boolean, hold: string): Animation {
  const style = getComputedStyle(el);
  const step = ms(style.getPropertyValue(opens ? '--os-dur-fold' : '--os-dur-fold-exit'));
  const easing = style.getPropertyValue('--os-ease-out').trim() || 'ease-out';
  const frames = poses.map(({ height, opacity, drop, margin }) => ({
    easing,
    '--os-fold': hold,
    ...(height !== undefined && {
      height: `${height}px`,
      minHeight: '0px',
      boxSizing: 'border-box',
      overflow: 'clip',
    }),
    ...(opacity !== undefined && { opacity }),
    ...(drop !== undefined && { translate: `0 ${drop}px` }),
    ...(margin !== undefined && { marginBlockEnd: `${margin}px` }),
  }));
  return el.animate(frames, { id: FOLD, duration: step * (poses.length - 1) });
}

const runningOn = (el: HTMLElement) => el.getAnimations().find((run) => run.id === FOLD);

/**
 * Runs flip, which opens or closes region, at once. When moves is true and motion is allowed, region's
 * height then tweens from where it was to where flip left it. While it tweens it holds --os-fold: the
 * region's shown display when flip changes its display, else visible, for a details' content. A call
 * with moves false stops a running tween, so a key lands the fold at once.
 */
export function fold(region: HTMLElement, flip: () => void, moves: boolean): void {
  const from = region.getBoundingClientRect().height;
  const shown = getComputedStyle(region).display;
  runningOn(region)?.cancel();
  flip();
  if (!moves || still()) return;
  const display = getComputedStyle(region).display;
  const to = region.getBoundingClientRect().height;
  if (to === from) return;
  let hold = 'visible';
  if (display !== shown) hold = display === 'none' ? shown : display;
  play(region, [{ height: from }, { height: to }], to > from, hold);
}

/**
 * Moves a bar to the state its hidden attribute already holds; call it once each time hidden changes.
 * When moves is true a shown bar fades in and rises from 8px low, and a hidden one, held in view, fades
 * out and drops 8px. A bar that glides sits in the flow: once it has faded its height closes, so what
 * follows slides up with it. Any other bar holds no room while it leaves. A change mid-motion turns the
 * motion back from where it is. Under reduced motion only the fade runs. moves false lands it at once.
 */
export function settleBar(bar: HTMLElement, moves: boolean, glides: boolean): void {
  const running = runningOn(bar);
  if (running && moves) {
    running.reverse();
    return;
  }
  running?.cancel();
  if (!moves) return;
  const drop = still() ? 0 : DROP;
  const shown = { opacity: 1, drop: 0 };
  const gone = { opacity: 0, drop };
  if (!bar.hidden) {
    play(bar, [gone, shown], true, BAR_SHOWN);
    return;
  }
  const held = play(bar, [shown, gone], false, BAR_SHOWN);
  if (glides && !drop) return;
  const height = bar.getBoundingClientRect().height;
  held.cancel();
  if (glides) {
    play(
      bar,
      [
        { ...shown, height },
        { ...gone, height },
        { ...gone, height: 0 },
      ],
      false,
      BAR_SHOWN,
    );
    return;
  }
  const margin = parseFloat(getComputedStyle(bar).marginBlockEnd) - height;
  play(
    bar,
    [
      { ...shown, margin },
      { ...gone, margin },
    ],
    false,
    BAR_SHOWN,
  );
}
