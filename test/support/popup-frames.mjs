// Records an overlay frame by frame, as painted. Each sample runs in a task posted from requestAnimationFrame,
// so it reads the frame after layout, ResizeObserver callbacks and paint, not the state before them.

/** Slows every CSS transition and animation in the page, so a frame sampler sees each step of an entrance. */
export async function slowMotion(page, rate = 0.2) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Animation.enable');
  await cdp.send('Animation.setPlaybackRate', { playbackRate: rate });
}

/**
 * Starts recording every element the selector matches on each painted frame. Given a second selector it
 * also records, on the same frames, how the page sits: its scroll, its width and where that element is.
 */
export const record = (page, selector, pinned) =>
  page.evaluate(
    ([sel, pin]) => {
      const ids = new WeakMap();
      let next = 0;
      const state = { frames: [], stop: false };
      globalThis.__frames = state;
      const read = (el) => {
        const cs = globalThis.getComputedStyle(el);
        const r = el.getBoundingClientRect();
        const m = cs.transform === 'none' ? [1] : cs.transform.match(/-?[\d.e]+/g).map(Number);
        if (!ids.has(el)) ids.set(el, next++);
        return {
          id: ids.get(el),
          rect: [r.left, r.top, r.right, r.bottom],
          opacity: Number(cs.opacity),
          scale: m[0],
          transform: cs.transform,
          translate: cs.translate,
          scaleProp: cs.scale,
          origin: cs.transformOrigin,
          visible: el.checkVisibility() && r.width > 0 && Number(cs.opacity) > 0.001,
        };
      };
      const channel = new globalThis.MessageChannel();
      channel.port1.onmessage = () => {
        const held = pin ? globalThis.document.querySelector(pin)?.getBoundingClientRect() : null;
        state.frames.push({
          t: globalThis.performance.now(),
          els: [...globalThis.document.querySelectorAll(sel)].map(read),
          page: {
            scrollX: globalThis.scrollX,
            scrollY: globalThis.scrollY,
            width: globalThis.document.documentElement.clientWidth,
            held: held ? [held.left, held.top, held.right, held.bottom] : null,
          },
        });
      };
      const loop = () => {
        if (state.stop) return;
        channel.port2.postMessage(0);
        globalThis.requestAnimationFrame(loop);
      };
      globalThis.requestAnimationFrame(loop);
    },
    [selector, pinned],
  );

/** Stops recording and returns the visible frames of each element, oldest first, keyed by element. */
export async function stop(page) {
  const frames = await page.evaluate(() => {
    globalThis.__frames.stop = true;
    return globalThis.__frames.frames;
  });
  const byElement = new Map();
  for (const frame of frames) {
    for (const el of frame.els) {
      if (!el.visible) continue;
      if (!byElement.has(el.id)) byElement.set(el.id, []);
      byElement.get(el.id).push({ t: frame.t, ...el });
    }
  }
  return [...byElement.values()];
}

/** How the page sat on each recorded frame, oldest first: its scroll, its width and the pinned element's rect. */
export const pageFrames = (page) =>
  page.evaluate(() => globalThis.__frames.frames.map((f) => ({ t: f.t, ...f.page })));

const NUMBER = /-?\d*\.?\d+(?:e-?\d+)?/g;

/** The move a frame's transform, translate and scale properties make about its origin: a scale and an offset per axis. */
export function motion(frame) {
  const m =
    frame.transform === 'none' ? [1, 0, 0, 1, 0, 0] : frame.transform.match(NUMBER).map(Number);
  const three = m.length === 16;
  const [a, b, c, d, e, f] = three ? [m[0], m[1], m[4], m[5], m[12], m[13]] : m;
  const [sx, sy = sx] =
    frame.scaleProp === 'none' ? [1] : frame.scaleProp.match(NUMBER).map(Number);
  const [tx, ty = 0] = frame.translate === 'none' ? [0] : frame.translate.match(NUMBER).map(Number);
  return { sx: sx * a, sy: sy * d, tx: sx * e + tx, ty: sy * f + ty, turned: b !== 0 || c !== 0 };
}

/** The frame's box as laid out, with the scale and the offset of that frame undone about its transform origin. */
export function untransformed(frame) {
  const { sx, sy, tx, ty } = motion(frame);
  const [ox, oy] = frame.origin.match(NUMBER).map(Number);
  const [left, top, right, bottom] = frame.rect;
  return {
    left: left - ox * (1 - sx) - tx,
    top: top - oy * (1 - sy) - ty,
    width: (right - left) / sx,
    height: (bottom - top) / sy,
  };
}

/**
 * How far, in px, the popup point that meets its anchor travels while the popup grows: the corner nearest
 * the anchor's centre, or the middle of the near edge for a centred popup. 0 when it grows from its anchor.
 */
export function drift(frames, anchor, { centred = false } = {}) {
  const rest = frames.at(-1).rect;
  const cx = (anchor[0] + anchor[2]) / 2;
  const cy = (anchor[1] + anchor[3]) / 2;
  const left = Math.abs(rest[0] - cx) <= Math.abs(rest[2] - cx);
  const top = Math.abs(rest[1] - cy) <= Math.abs(rest[3] - cy);
  const point = (r) => [centred ? (r[0] + r[2]) / 2 : left ? r[0] : r[2], top ? r[1] : r[3]];
  const home = point(rest);
  return Math.max(
    ...frames.map((f) => Math.hypot(point(f.rect)[0] - home[0], point(f.rect)[1] - home[1])),
  );
}

/** The transform origins the popup showed on its visible frames. */
export const origins = (frames) => [...new Set(frames.map((f) => f.origin))];
