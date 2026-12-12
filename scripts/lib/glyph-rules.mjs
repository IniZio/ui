import { pathBounds } from './svg-bounds.mjs';

export const CENTRE_TOLERANCE = 0.6;

const GEOMETRY = {
  path: ['d'],
  circle: ['cx', 'cy', 'r'],
  rect: ['x', 'y', 'width', 'height', 'rx', 'ry'],
  line: ['x1', 'y1', 'x2', 'y2'],
  polyline: ['points'],
  g: [],
};
const PAINT = ['fill', 'stroke', 'opacity', 'fill-rule', 'stroke-dasharray', 'stroke-linecap'];
const TAG = /<(\/?)([a-z]+)((?:\s+[a-z0-9-]+="[^"]*")*)\s*(\/?)>/g;

export function parseBody(body) {
  const elements = [];
  const stack = [];
  const problems = [];
  let rest = body;
  for (const [text, closing, name, attrText, selfClosing] of body.matchAll(TAG)) {
    rest = rest.replace(text, '');
    if (closing) stack.pop();
    else if (name in GEOMETRY) {
      const attrs = Object.fromEntries(
        [...attrText.matchAll(/([a-z0-9-]+)="([^"]*)"/g)].map((a) => [a[1], a[2]]),
      );
      elements.push({ name, attrs, inherited: Object.assign({}, ...stack) });
      if (!selfClosing) stack.push(attrs);
    } else
      problems.push('<' + name + '> is not allowed; use path, circle, rect, line, polyline or g');
  }
  if (rest.trim() !== '')
    problems.push('markup the check cannot read: ' + rest.trim().slice(0, 60));
  return { elements, problems };
}

const unknownAttr = (name, key) =>
  key === 'stroke-width' || key === 'stroke-linejoin'
    ? key + ' is set by Icon, not by a glyph'
    : '<' + name + '> has the attribute ' + key + ', which is not allowed';

const PAINT_RULES = [
  ({ attrs }) =>
    'fill' in attrs && attrs.fill !== 'currentColor'
      ? 'fill is ' + attrs.fill + '; a filled mark uses currentColor'
      : null,
  ({ attrs }) =>
    'stroke' in attrs && attrs.stroke !== 'none'
      ? 'stroke is ' + attrs.stroke + '; only none is allowed, the colour is currentColor'
      : null,
  (el, paint) =>
    paint['fill-rule'] !== undefined && paint['fill-rule'] !== 'evenodd'
      ? 'fill-rule is ' + paint['fill-rule']
      : null,
  ({ attrs }, paint) =>
    'fill-rule' in attrs && paint.fill !== 'currentColor'
      ? 'fill-rule on a mark that is not filled'
      : null,
  ({ attrs }) =>
    'stroke-linecap' in attrs &&
    !(attrs['stroke-linecap'] === 'butt' && 'stroke-dasharray' in attrs)
      ? 'stroke-linecap is round everywhere except butt on a dashed mark'
      : null,
  ({ attrs }) =>
    'opacity' in attrs && !(Number(attrs.opacity) > 0 && Number(attrs.opacity) <= 1)
      ? 'opacity ' + attrs.opacity + ' is not in (0, 1]'
      : null,
];

function paintProblems(el) {
  const allowed = [...GEOMETRY[el.name], ...PAINT];
  const paint = { ...el.inherited, ...el.attrs };
  return [
    ...Object.keys(el.attrs).flatMap((key) =>
      allowed.includes(key) ? [] : unknownAttr(el.name, key),
    ),
    ...PAINT_RULES.flatMap((rule) => rule(el, paint) ?? []),
  ];
}

function pointsBounds(points) {
  const nums = points
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  const xs = nums.filter((_, i) => i % 2 === 0);
  const ys = nums.filter((_, i) => i % 2 === 1);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

function geometryBounds({ name, attrs }) {
  const n = (k) => Number(attrs[k] ?? 0);
  if (name === 'path') return pathBounds(attrs.d);
  if (name === 'circle')
    return [n('cx') - n('r'), n('cy') - n('r'), n('cx') + n('r'), n('cy') + n('r')];
  if (name === 'rect') return [n('x'), n('y'), n('x') + n('width'), n('y') + n('height')];
  if (name === 'line') {
    const [xs, ys] = [
      [n('x1'), n('x2')],
      [n('y1'), n('y2')],
    ];
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }
  return pointsBounds(attrs.points);
}

/** [minX, minY, maxX, maxY] of everything a glyph inks, stroke width included. */
export function inkBox(elements, stroke) {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const el of elements.filter((e) => e.name !== 'g')) {
    const [x0, y0, x1, y1] = geometryBounds(el);
    const grow = { ...el.inherited, ...el.attrs }.stroke === 'none' ? 0 : stroke / 2;
    box[0] = Math.min(box[0], x0 - grow);
    box[1] = Math.min(box[1], y0 - grow);
    box[2] = Math.max(box[2], x1 + grow);
    box[3] = Math.max(box[3], y1 + grow);
  }
  return box;
}

function boxProblems([x0, y0, x1, y1], grid) {
  const problems = [];
  const slack = 1e-6;
  const fmt = (list) => list.map((v) => v.toFixed(2)).join(' ');
  if (Math.min(x0, y0) < -slack || Math.max(x1, y1) > grid + slack) {
    problems.push('ink box ' + fmt([x0, y0, x1, y1]) + ' leaves the 0 to ' + grid + ' grid');
  }
  const off = [(x0 + x1) / 2 - grid / 2, (y0 + y1) / 2 - grid / 2];
  if (off.some((v) => Math.abs(v) > CENTRE_TOLERANCE)) {
    problems.push(
      'ink centre is off by ' + fmt(off) + ', at most ' + CENTRE_TOLERANCE + ' allowed',
    );
  }
  return problems;
}

/** Everything wrong with one glyph under the rule: one grid, one stroke width, centred ink, currentColor fills. */
export function glyphProblems(name, glyph, { grid, stroke }) {
  const problems = [];
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) problems.push('name is not kebab case');
  if (glyph.source !== 'lucide' && glyph.source !== 'own')
    problems.push('source is ' + glyph.source);
  const parsed = parseBody(glyph.body);
  problems.push(...parsed.problems, ...parsed.elements.flatMap(paintProblems));
  if (problems.length > 0) return problems;
  if (parsed.elements.every((el) => el.name === 'g')) return ['the body draws nothing'];
  return boxProblems(inkBox(parsed.elements, stroke), grid);
}
