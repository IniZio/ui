const ARITY = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
const TAU = 2 * Math.PI;
const NUMBER = /^[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/;

function reader(d) {
  let i = 0;
  const skip = () => {
    while (i < d.length && /[\s,]/.test(d[i])) i++;
  };
  return {
    done() {
      skip();
      return i >= d.length;
    },
    command() {
      skip();
      return /[a-zA-Z]/.test(d[i]) ? d[i++] : null;
    },
    number() {
      skip();
      const match = NUMBER.exec(d.slice(i));
      if (!match) throw new Error('expected a number at ' + i + ' in ' + d);
      i += match[0].length;
      return Number(match[0]);
    },
    flag() {
      skip();
      const c = d[i++];
      if (c !== '0' && c !== '1')
        throw new Error('expected an arc flag at ' + (i - 1) + ' in ' + d);
      return Number(c);
    },
  };
}

function readArgs(r, upper) {
  if (upper !== 'A') return Array.from({ length: ARITY[upper] }, () => r.number());
  return [r.number(), r.number(), r.number(), r.flag(), r.flag(), r.number(), r.number()];
}

const repeatOf = (cmd) => ({ M: 'L', m: 'l' })[cmd] ?? cmd;

/** The commands of path data as [letter, args] pairs, arc flags read one digit at a time. */
export function pathCommands(d) {
  const r = reader(d);
  const commands = [];
  let cmd = null;
  while (!r.done()) {
    const explicit = r.command();
    if (explicit !== null) cmd = explicit;
    else if (cmd === null || ARITY[cmd.toUpperCase()] === 0)
      throw new Error('stray number in ' + d);
    else cmd = repeatOf(cmd);
    if (!(cmd.toUpperCase() in ARITY)) throw new Error('unknown path command ' + cmd);
    commands.push([cmd, readArgs(r, cmd.toUpperCase())]);
  }
  return commands;
}

const cubicAt = (a, b, c, d, t) =>
  (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;

const quadAt = (a, b, c, t) => (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c;

function cubicRoots(a, b, c, d) {
  const qa = -a + 3 * b - 3 * c + d;
  const qb = 2 * (a - 2 * b + c);
  const qc = b - a;
  if (Math.abs(qa) < 1e-12) return Math.abs(qb) < 1e-12 ? [] : [-qc / qb];
  const disc = qb * qb - 4 * qa * qc;
  if (disc < 0) return [];
  const s = Math.sqrt(disc);
  return [(-qb + s) / (2 * qa), (-qb - s) / (2 * qa)];
}

const ang = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);

function arcCentre([x1, y1, rx0, ry0, phiDeg, fa, fs, x2, y2]) {
  const phi = (phiDeg * Math.PI) / 180;
  const [cos, sin] = [Math.cos(phi), Math.sin(phi)];
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const x1p = cos * dx + sin * dy;
  const y1p = -sin * dx + cos * dy;
  const scale = Math.max(1, Math.sqrt((x1p / rx0) ** 2 + (y1p / ry0) ** 2));
  const [rx, ry] = [Math.abs(rx0) * scale, Math.abs(ry0) * scale];
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  const co = (fa === fs ? -1 : 1) * Math.sqrt(Math.max(0, num / den));
  const cxp = (co * rx * y1p) / ry;
  const cyp = (-co * ry * x1p) / rx;
  const u = [(x1p - cxp) / rx, (y1p - cyp) / ry];
  const v = [(-x1p - cxp) / rx, (-y1p - cyp) / ry];
  let dt = ang(...u, ...v);
  if (!fs && dt > 0) dt -= TAU;
  if (fs && dt < 0) dt += TAU;
  return {
    cx: cos * cxp - sin * cyp + (x1 + x2) / 2,
    cy: sin * cxp + cos * cyp + (y1 + y2) / 2,
    rx,
    ry,
    cos,
    sin,
    t1: ang(1, 0, ...u),
    dt,
  };
}

const mod = (v) => ((v % TAU) + TAU) % TAU;

function arcPoints(args) {
  const [, , rx, ry, , , , x2, y2] = args;
  if (rx === 0 || ry === 0) return [[x2, y2]];
  const { cx, cy, rx: ax, ry: ay, cos, sin, t1, dt } = arcCentre(args);
  const at = (t) => [
    cx + ax * Math.cos(t) * cos - ay * Math.sin(t) * sin,
    cy + ax * Math.cos(t) * sin + ay * Math.sin(t) * cos,
  ];
  const base = [Math.atan2(-ay * sin, ax * cos), Math.atan2(ay * cos, ax * sin)];
  const points = [[x2, y2]];
  for (const c of base.flatMap((t) => [t, t + Math.PI])) {
    const delta = dt >= 0 ? mod(c - t1) : -mod(t1 - c);
    if (Math.abs(delta) <= Math.abs(dt)) points.push(at(t1 + delta));
  }
  return points;
}

function curvePoints(st, controls, end) {
  const [x0, y0] = [st.x, st.y];
  const xs = [x0, ...controls.map((p) => p[0]), end[0]];
  const ys = [y0, ...controls.map((p) => p[1]), end[1]];
  const cubic = controls.length === 2;
  const roots = (v) => (cubic ? cubicRoots(...v) : [(v[0] - v[1]) / (v[0] - 2 * v[1] + v[2])]);
  const at = (v, t) => (cubic ? cubicAt(...v, t) : quadAt(...v, t));
  const ts = [...roots(xs), ...roots(ys)].filter((t) => t > 0 && t < 1);
  return [end, ...ts.map((t) => [at(xs, t), at(ys, t)])];
}

const reflect = (st, kind) =>
  st.ctrl?.kind === kind ? [2 * st.x - st.ctrl.x, 2 * st.y - st.ctrl.y] : [st.x, st.y];

function absolute(upper, a, ox, oy) {
  if (upper === 'H') return [a[0] + ox];
  if (upper === 'V') return [a[0] + oy];
  if (upper === 'A') return [...a.slice(0, 5), a[5] + ox, a[6] + oy];
  return a.map((v, i) => v + (i % 2 === 0 ? ox : oy));
}

function curve(st, kind, controls, end) {
  st.pts.push(...curvePoints(st, controls, end));
  st.ctrl = { kind, x: controls[controls.length - 1][0], y: controls[controls.length - 1][1] };
  [st.x, st.y] = end;
}

const MOVES = {
  M: (st, a) => {
    [st.x, st.y] = a;
    [st.sx, st.sy] = a;
    st.pts.push(a);
  },
  L: (st, a) => {
    [st.x, st.y] = a;
    st.pts.push(a);
  },
  H: (st, a) => MOVES.L(st, [a[0], st.y]),
  V: (st, a) => MOVES.L(st, [st.x, a[0]]),
  C: (st, a) => curve(st, 'c', [a.slice(0, 2), a.slice(2, 4)], a.slice(4, 6)),
  S: (st, a) => curve(st, 'c', [reflect(st, 'c'), a.slice(0, 2)], a.slice(2, 4)),
  Q: (st, a) => curve(st, 'q', [a.slice(0, 2)], a.slice(2, 4)),
  T: (st, a) => curve(st, 'q', [reflect(st, 'q')], a),
  A: (st, a) => {
    st.pts.push(...arcPoints([st.x, st.y, ...a]));
    [st.x, st.y] = [a[5], a[6]];
  },
  Z: (st) => {
    [st.x, st.y] = [st.sx, st.sy];
  },
};

/** [minX, minY, maxX, maxY] of the path's geometry, with no stroke width. */
export function pathBounds(d) {
  const st = { x: 0, y: 0, sx: 0, sy: 0, ctrl: null, pts: [] };
  for (const [cmd, a] of pathCommands(d)) {
    const upper = cmd.toUpperCase();
    const relative = cmd !== upper;
    MOVES[upper](st, absolute(upper, a, relative ? st.x : 0, relative ? st.y : 0));
    if (upper !== 'C' && upper !== 'S' && upper !== 'Q' && upper !== 'T') st.ctrl = null;
  }
  const xs = st.pts.map((p) => p[0]);
  const ys = st.pts.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}
