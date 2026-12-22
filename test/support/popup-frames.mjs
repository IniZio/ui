// Records an overlay frame by frame, as painted. Each sample runs in a task posted from requestAnimationFrame,
// so it reads the frame after layout, ResizeObserver callbacks and paint, not the state before them.

/** Slows every CSS transition and animation in the page, so a frame sampler sees each step of an entrance. */
export async function slowMotion(page, rate = 0.2) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Animation.enable');
  await cdp.send('Animation.setPlaybackRate', { playbackRate: rate });
}

/** Starts recording every element the selector matches on each painted frame. */
export const record = (page, selector) =>
  page.evaluate((sel) => {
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
        origin: cs.transformOrigin,
        visible: el.checkVisibility() && r.width > 0 && Number(cs.opacity) > 0.001,
      };
    };
    const channel = new globalThis.MessageChannel();
    channel.port1.onmessage = () => {
      state.frames.push({
        t: globalThis.performance.now(),
        els: [...globalThis.document.querySelectorAll(sel)].map(read),
      });
    };
    const loop = () => {
      if (state.stop) return;
      channel.port2.postMessage(0);
      globalThis.requestAnimationFrame(loop);
    };
    globalThis.requestAnimationFrame(loop);
  }, selector);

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
