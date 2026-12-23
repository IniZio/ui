/** Names a fold's, a bar's or a toast glide's motion, so the next change finds the one still running. */
const FOLD = 'os-fold';
/** Names what keeps a leaving toast, or a closing toast stack, in view through its exit. */
const KEEP = 'os-fold-keep';
/** The tokens each kind of motion runs on: its enter time, its exit time and its curve. */
const TIMING = {
  fold: ['--os-dur-fold', '--os-dur-fold-exit', '--os-ease-out'],
  toast: ['--os-dur-toast', '--os-dur-toast-exit', '--os-ease-toast'],
} as const;
/** How far a bar sits below its place as it arrives and as it leaves. */
const DROP = 8;
/** The display a bar holds while it leaves. Every bar lays out as a flex row. */
const BAR_SHOWN = 'flex';

export const ms = (time: string) => parseFloat(time) * (time.trim().endsWith('ms') ? 1 : 1000) || 0;
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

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

const framesOf = (poses: Pose[], hold: string | null, easing: string) =>
  poses.map(({ height, opacity, drop, margin }) => ({
    easing,
    ...(hold !== null && { '--os-fold': hold }),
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

/**
 * Plays poses on el as evenly spaced steps, each over the kind's enter time when opens, else its exit
 * time, on its curve. hold is the value of --os-fold throughout, which a part's CSS reads so a closed part
 * stays in view while it moves; null holds nothing, for a part that stays shown. Nothing waits on it, and it leaves no style behind.
 */
function play(
  el: HTMLElement,
  poses: Pose[],
  opens: boolean,
  hold: string | null,
  kind: keyof typeof TIMING = 'fold',
  id = FOLD,
): Animation {
  const [enter, exit, ease] = TIMING[kind];
  const style = getComputedStyle(el);
  const step = ms(style.getPropertyValue(opens ? enter : exit));
  const easing = style.getPropertyValue(ease).trim() || 'ease-out';
  return el.animate(framesOf(poses, hold, easing), { id, duration: step * (poses.length - 1) });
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

/** Where each toast is painted, by the top of its box in px. */
export type Tops = Map<HTMLElement, number>;

/** Where each element is painted now, any motion on it included. */
export const topsOf = (els: Iterable<HTMLElement>): Tops =>
  new Map([...els].map((el) => [el, el.getBoundingClientRect().top]));

/** Ends what keep and closeUp run on el, so it shows as its CSS has it now. */
export function release(el: HTMLElement): void {
  for (const run of el.getAnimations()) if (run.id === FOLD || run.id === KEEP) run.cancel();
}

/**
 * Keeps el in view through the toast exit (--os-dur-toast-exit), holding --os-fold at display. Call it
 * before the change that hides el, so its exit transition starts from where it is.
 */
export function keep(el: HTMLElement, display = 'flex'): Animation {
  release(el);
  return play(el, [{}, {}], false, display, 'toast', KEEP);
}

/**
 * Closes a toast stack up after a change took the toasts in leaving out of its flow. before holds where
 * each toast was painted just before the change, leaving ones included. Each leaving toast is kept where
 * it was through its exit. When moves is true and motion is allowed, every other toast glides from where
 * it was painted to its new place over --os-dur-toast on --os-ease-toast, so a glide still running goes
 * on from where it is; else it is there at once.
 */
export function closeUp(before: Tops, leaving: HTMLElement[], moves: boolean): void {
  const staying = [...before.keys()].filter((el) => !leaving.includes(el));
  for (const el of staying) runningOn(el)?.cancel();
  for (const el of leaving) {
    const kept = el.getAnimations().find((run) => run.id === KEEP) ?? keep(el);
    const effect = kept.effect as KeyframeEffect;
    effect.setKeyframes(framesOf([{}, {}], 'flex', 'linear'));
    const drop = (before.get(el) ?? 0) - el.getBoundingClientRect().top;
    effect.setKeyframes(framesOf([{ drop }, { drop }], 'flex', 'linear'));
  }
  if (!moves || still()) return;
  for (const el of staying) {
    const drop = (before.get(el) ?? 0) - el.getBoundingClientRect().top;
    if (el.isConnected && Math.abs(drop) > 0.01)
      play(el, [{ drop }, { drop: 0 }], true, null, 'toast');
  }
}
