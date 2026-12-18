import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

export { h };
export const render = (node) => renderToStaticMarkup(node);

export const glyph = (name) =>
  `<svg class="os-icon" aria-hidden="true" data-glyph="${name}"><use href="#${name}"></use></svg>`;

/** Box of every conversation part and glyph in the page, in document order. */
export const geometry = (page) =>
  page.evaluate(() =>
    [...globalThis.document.querySelectorAll('[class^="os-conversation"], svg.os-icon')].map(
      (el) => {
        const r = el.getBoundingClientRect();
        const round = (n) => Math.round(n * 100) / 100;
        return [el.getAttribute('class'), round(r.x), round(r.y), round(r.width), round(r.height)];
      },
    ),
  );

/** Computed values of the first element the selector finds. */
export const read = (page, selector, props) =>
  page
    .locator(selector)
    .first()
    .evaluate((el, list) => {
      const cs = globalThis.getComputedStyle(el);
      return Object.fromEntries(list.map((p) => [p, cs[p]]));
    }, props);

/** What a CSS value paints as a colour in the page. */
export const paint = (page, value) =>
  page.evaluate((v) => {
    const probe = globalThis.document.createElement('div');
    probe.style.backgroundColor = v;
    globalThis.document.body.append(probe);
    const out = globalThis.getComputedStyle(probe).backgroundColor;
    probe.remove();
    return out;
  }, value);
