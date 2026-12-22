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
 * also records, on the same frames, how the page sits: its scroll, the layout width of the document and of
 * its body, the height the window shows, and the rect of that element and of every element marked data-motion-mark.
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
        const doc = globalThis.document;
        const held = pin ? doc.querySelector(pin)?.getBoundingClientRect() : null;
        const rectOf = (el) => {
          const r = el.getBoundingClientRect();
          return [r.left, r.top, r.right, r.bottom];
        };
        state.frames.push({
          t: globalThis.performance.now(),
          els: [...globalThis.document.querySelectorAll(sel)].map(read),
          page: {
            scrollX: globalThis.scrollX,
            scrollY: globalThis.scrollY,
            docWidth: doc.documentElement.getBoundingClientRect().width,
            bodyWidth: doc.body.getBoundingClientRect().width,
            visibleHeight: doc.documentElement.clientHeight,
            held: held ? [held.left, held.top, held.right, held.bottom] : null,
            marks: Object.fromEntries(
              [...doc.querySelectorAll('[data-motion-mark]')].map((el) => [
                el.getAttribute('data-motion-mark'),
                rectOf(el),
              ]),
            ),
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

/** How the page sat on each recorded frame, oldest first: see record. */
export const pageFrames = (page) =>
  page.evaluate(() => globalThis.__frames.frames.map((f) => ({ t: f.t, ...f.page })));

/**
 * Puts four blocks in the page, before an overlay opens, that sit on its width in the four ways a page
 * lays things out: centred in the body, at the right edge in flow, fixed at the right edge, and fixed with
 * a width of 100vw. Each is marked for record. They take no pointer events and hold no content.
 */
export const placeMarks = (page) =>
  page.evaluate(() => {
    const doc = globalThis.document;
    const mark = (name, style) => {
      const el = doc.createElement('div');
      el.setAttribute('data-motion-mark', name);
      el.setAttribute('aria-hidden', 'true');
      el.style.cssText = `height:6px;background:#c0c;pointer-events:none;${style}`;
      return el;
    };
    doc.body.prepend(
      mark('centred in the body', 'width:200px;margin:0 auto'),
      mark('right edge in flow', 'width:80px;margin-left:auto'),
      mark('fixed at the right edge', 'position:fixed;top:8px;right:0;width:24px'),
      mark('fixed, 100vw wide', 'position:fixed;top:20px;left:0;width:100vw'),
    );
  });

/**
 * Puts a SaveBar and a Toast in the page, as the plain HTML renders them, with the stylesheet rules they
 * need (a React page loads only the parts it uses). Each is marked for record. The toast is shown, and the
 * bar sits at top px from the top of the document.
 */
export const placeParts = (page, css, top) =>
  page.evaluate(
    ([rules, y]) => {
      const doc = globalThis.document;
      const style = doc.createElement('style');
      style.textContent = rules;
      doc.head.append(style);
      const glyph = (name) =>
        `<svg class="os-icon" aria-hidden="true" data-glyph="${name}"><use href="/dist/icons.svg#${name}"></use></svg>`;
      const bar = doc.createElement('div');
      bar.className = 'os-save-bar';
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', 'Unsaved changes');
      bar.setAttribute('data-motion-mark', 'SaveBar');
      bar.innerHTML =
        `<span class="os-save-bar-message">${glyph('circle-alert')}Unsaved changes</span>` +
        '<div class="os-save-bar-actions">' +
        '<button class="os-button" type="button" data-variant="default" data-size="md">Discard</button>' +
        '<button class="os-button" type="button" data-variant="primary" data-size="md">Save changes</button></div>';
      const toast = doc.createElement('section');
      toast.className = 'os-toast-viewport';
      toast.setAttribute('popover', 'manual');
      toast.setAttribute('aria-label', 'Notifications');
      toast.setAttribute('data-motion-mark', 'Toast');
      toast.innerHTML =
        `<div class="os-toast" role="status" data-tone="ok">${glyph('status-ok')}<p class="os-toast-text">Run queued</p>` +
        `<button type="button" class="os-toast-action">Undo</button></div>`;
      // The bar sits in a block as wide as the page, out of the flow of the body (a story centres its body).
      const column = doc.createElement('div');
      column.style.cssText = `position:absolute;left:0;right:0;top:${y}px`;
      column.append(bar);
      doc.body.append(column, toast);
      toast.showPopover();
    },
    [css, top],
  );

/** The rules of a stylesheet that mention a SaveBar or a Toast, grouped as the sheet groups them. */
export const partRules = (page, href) =>
  page.evaluate(async (url) => {
    const text = await (await globalThis.fetch(url)).text();
    const sheet = new globalThis.CSSStyleSheet();
    sheet.replaceSync(text);
    const wanted = /os-(save-bar|toast)/;
    const keep = (rule) => {
      if (rule.selectorText !== undefined)
        return wanted.test(rule.selectorText) ? rule.cssText : '';
      if (rule instanceof globalThis.CSSKeyframesRule)
        return /toast|save/i.test(rule.name) ? rule.cssText : '';
      if (!rule.cssRules) return '';
      const inner = [...rule.cssRules].map(keep).join('');
      return inner ? rule.cssText.slice(0, rule.cssText.indexOf('{') + 1) + inner + '}' : '';
    };
    return [...sheet.cssRules].map(keep).join('\n');
  }, href);

/**
 * What a person would see move on the page between its first recorded frame and the rest: it scrolls, its
 * document or body changes width, a marked block or the trigger moves or changes size. Each problem names
 * the first frame it shows on and its numbers. 0.01px is the tolerance: layout rounds to 1/64px.
 */
export function pageProblems(frames, tolerance = 0.01) {
  const [first, ...rest] = frames;
  const problems = [];
  const differs = (a, b) => Math.abs(a - b) > tolerance;
  const fmt = (n) => String(Math.round(n * 100) / 100);
  for (const key of ['scrollX', 'scrollY', 'docWidth', 'bodyWidth']) {
    const at = rest.findIndex((frame) => differs(frame[key], first[key]));
    if (at >= 0)
      problems.push(
        `${key} went from ${fmt(first[key])} to ${fmt(rest[at][key])} on frame ${at + 2}`,
      );
  }
  const rects = (frame) => ({ trigger: frame.held, ...frame.marks });
  for (const [name, was] of Object.entries(rects(first))) {
    const at = rest.findIndex((frame) => {
      const now = rects(frame)[name];
      return !now || now.some((v, i) => differs(v, was[i]));
    });
    if (at < 0) continue;
    const now = rects(rest[at])[name];
    if (!now) {
      problems.push(`the ${name} was gone on frame ${at + 2}`);
      continue;
    }
    const size = (r) => [r[2] - r[0], r[3] - r[1]];
    const resized = size(now).some((v, i) => differs(v, size(was)[i]));
    problems.push(
      `the ${name} ${resized ? 'resized' : 'moved'} on frame ${at + 2}: left ${fmt(was[0])} to ${fmt(now[0])}, top ${fmt(was[1])} to ${fmt(now[1])}, width ${fmt(size(was)[0])} to ${fmt(size(now)[0])}, height ${fmt(size(was)[1])} to ${fmt(size(now)[1])}`,
    );
  }
  return problems;
}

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
