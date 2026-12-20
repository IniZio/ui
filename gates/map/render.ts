import {
  isClipped,
  type Action,
  type Clipped,
  type Counted,
  type Expectation,
} from '../overlay.ts';
import type { HitTarget, RowBoxes } from '../gate-data.ts';
import type { Cell, ComponentPage, Model, ViewportId } from './model.ts';
import { VIEWPORTS } from './model.ts';

const esc = (s: string | number) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const secs = (n: number) => (n >= 100 ? n.toFixed(0) : n.toFixed(1)) + ' s';
const hue = (i: number) => `hsl(${(i * 67) % 360} 70% 42%)`;
const tone = (t: { small: boolean }) => (t.small ? '#c0392b' : '#2f8f5b');
const short = { desktop: 'D', tablet: 'T', phone: 'P' } as const;
const pct = (n: number | null | undefined) =>
  n === null || n === undefined ? 'sizes differ' : (n * 100).toFixed(3) + '%';

const shell = (title: string, root: string, body: string, model: Model) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="${root}assets/style.css"></head>
<body>
<header class="top"><h1>Gate map</h1>
<nav><a href="${root}index.html">Overview</a><a href="${root}index.html#matrix">Matrix</a><a href="${root}index.html#cost">Cost of change</a>
<button class="pill" data-scheme="light">light pictures</button><button class="pill" data-scheme="dark">dark pictures</button></nav>
<span class="meta">built from commit ${esc(model.head)}, ${esc(model.generated.slice(0, 16).replace('T', ' '))} UTC</span></header>
<main>${body}</main><script src="${root}assets/map.js"></script></body></html>`;

function cellHtml(cell: Cell, name: string, root: string): string {
  const link = `${root}components/${encodeURIComponent(name)}.html#${cell.gate}`;
  const flag = cell.hollow ? ' hollow' : '';
  const tip = cell.note ? ` title="${esc(cell.note)}"` : '';
  if (cell.state === 'na') return `<td class="c-na"${tip}><span>·</span></td>`;
  if (cell.state === 'gap') return `<td class="c-gap"${tip}><a href="${link}">gap</a></td>`;
  if (cell.state === 'notrun') {
    return `<td class="c-notrun" title="planned, not in this run"><a href="${link}">${cell.planned}</a></td>`;
  }
  const text = `${cell.ran}${cell.ran < cell.planned ? '/' + cell.planned : ''} · ${cell.seconds.toFixed(cell.seconds < 10 ? 1 : 0)}s`;
  return `<td class="c-${cell.state}${flag}"${tip}><a href="${link}">${text}</a></td>`;
}

function matrixHtml(model: Model, root: string): string {
  const gates = model.gates;
  const head1 = gates
    .map((g) => `<th colspan="3" title="${esc(g.says)}">${g.id} ${esc(g.title)}</th>`)
    .join('');
  const head2 = gates.map(() => VIEWPORTS.map((v) => `<th>${short[v]}</th>`).join('')).join('');
  const rows = model.matrix
    .map((r) => {
      const link =
        r.kind === 'suite'
          ? esc(r.name)
          : `<a href="${root}components/${encodeURIComponent(r.name)}.html">${esc(r.name)}</a>`;
      return `<tr><td class="name">${link}</td>${r.cells.map((c) => cellHtml(c, r.name, root)).join('')}</tr>`;
    })
    .join('\n');
  return `<div class="legend">
<span><i class="c-pass"></i>passed: checks run · seconds</span><span><i class="c-fail"></i>failed</span>
<span><i class="c-pending"></i>on the pending list</span><span><i class="c-notrun"></i>planned, not in this run</span>
<span><i class="c-gap"></i>gap: a gate could apply and nothing is checked (hover for the reason)</span>
<span><i class="c-na"></i>not applicable by design</span><span><b class="bad">!</b> ran, but looked at nothing</span></div>
<div class="matrix-wrap"><table class="matrix"><thead><tr><th class="name" rowspan="2">Component</th>${head1}</tr><tr>${head2}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

function overview(model: Model): string {
  const s = model.scope;
  const vp = VIEWPORTS.map((v) => `${v} ${s.byViewport[v].ran} of ${s.byViewport[v].planned}`).join(
    ', ',
  );
  const partial = s.partial
    ? `<p><b>Partial run.</b> ${s.ran} of the ${s.planned} planned checks are in this map (${vp}). Components with a check here: ${esc(s.components.ran.join(', ')) || 'none'}. ${s.components.notRun.length} components have none; their cells read as planned and grey.</p>`
    : `<p><b>Full run.</b> All ${s.planned} planned checks are in this map.</p>`;
  const runs = model.runs
    .map(
      (r) =>
        `<li>${esc(r.start.slice(0, 19).replace('T', ' '))} UTC: ${r.tests} tests, ${secs(r.wallSeconds)} wall time on ${r.workers} workers, ${secs(r.testSeconds)} of test time</li>`,
    )
    .join('');
  const gates = model.gates
    .map(
      (g) => `<section class="gate" id="${g.id}"><h3>${g.id} ${esc(g.title)}</h3>
<p>${esc(g.says)}</p><p class="stands">Stands on: ${esc(g.stands)}</p>
<div class="counts"><span>${g.planned} planned</span><span class="n-pass"><b>${g.passed}</b> passed</span><span class="n-fail"><b>${g.failed}</b> failed</span>
<span class="n-pending"><b>${g.pending}</b> on the pending list</span><span><b>${g.notRun}</b> not in this run</span><span><b>${secs(g.seconds)}</b></span></div>
<div class="stands">runs at ${g.viewports.join(', ') || 'no viewport'}</div></section>`,
    )
    .join('\n');
  const gaps = Object.entries(model.gapCounts)
    .map(([k, n]) => `<li>${n} components with a <b>${esc(k)}</b> gap</li>`)
    .join('');
  const hot = model.cost.rows.filter((r) => r.edited > 0).slice(0, 15);
  const hotHtml = hot
    .map(
      (r) =>
        `<tr><td><a href="components/${encodeURIComponent(r.component)}.html#rows">${esc(r.component)}</a></td><td>${esc(r.row)}</td><td class="num">${r.edited}</td><td class="num">${r.added}</td><td class="mono">${esc(
          Object.entries(r.fields)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 4)
            .map(([f, n]) => `${f} ${n}`)
            .join(', '),
        )}</td></tr>`,
    )
    .join('');
  const repeated = model.cost.repeated
    .slice(0, 20)
    .map(
      (r) =>
        `<tr><td class="mono">${esc(r.property)} ${esc(r.value)}</td><td class="num">${r.rows.length}</td><td class="num">${r.components}</td><td><details><summary>rows</summary>${esc(r.rows.join('; '))}</details></td></tr>`,
    )
    .join('');
  const timing = Object.entries(model.timing.byGate)
    .sort((a, b) => b[1] - a[1])
    .map(([g, n]) => `<tr><td>${esc(g)}</td><td class="num">${secs(n)}</td></tr>`)
    .join('');
  const contrast = model.contrast
    ? `<h3>Tightest contrast pairs in this run</h3><table class="rows"><tr><th>pair</th><th>theme/scheme</th><th>ratio</th><th>needs</th></tr>${model.contrast.worst
        .map(
          (p) =>
            `<tr><td>${esc(p.pair)}</td><td>${esc(p.scheme)}</td><td class="num">${p.ratio}</td><td class="num">${p.min}</td></tr>`,
        )
        .join('')}</table>`
    : '';
  const body = `<h1 style="font-size:20px;margin:0 0 10px">What the gates check</h1>
<div class="scope ${s.partial ? 'partial' : ''}">${partial}<ul class="muted">${runs}</ul>${s.extra > 0 ? `<p>${s.extra} recorded checks are not in the plan and are left out.</p>` : ''}</div>
<h2 id="gates">The ten gates</h2><div class="gates">${gates}</div>
<h2 id="matrix">Component by gate, per viewport</h2>
<p class="muted">Columns are D desktop, T tablet, P phone. A cell shows checks run and seconds, and links to the component page.</p>
${matrixHtml(model, '')}
<h2 id="gaps">Where nothing is checked</h2>
<p>A <b>gap</b> cell is a place a gate could apply and the plan has no check. Each is derived from the code. A gate with no plan at a viewport is not a gap, since the plan says so (<code>gates/checks.ts</code>). A component gap is derived from its gates file, its fixture or its stylesheet, and the component page says how.</p>
<ul>${gaps || '<li>none found</li>'}</ul>
<h2 id="cost">Cost of change</h2>
<p>From ${model.cost.commits} commits that touched a gates file or the pending list. A row is <b>edited</b> when a commit changes an expected value it states, and <b>added</b> when it first appears.</p>
<h3>Rows edited most</h3><table class="rows"><tr><th>component</th><th>row</th><th>edits</th><th>added</th><th>what changed</th></tr>${hotHtml}</table>
<h3>Numbers stated by many rows</h3><p class="muted">A token change to one of these has to touch every row listed.</p>
<table class="rows"><tr><th>property and value</th><th>rows</th><th>components</th><th></th></tr>${repeated}</table>
${model.cost.unread.length ? `<p class="muted">Gates files that could not be read from history: ${esc(model.cost.unread.join('; '))}</p>` : ''}
<h2 id="time">Time in this run</h2><table class="rows"><tr><th>gate step</th><th>seconds</th></tr>${timing}</table>
${contrast}`;
  return shell('Gate map', '', body, model);
}

function sentenceOf(a: Action): string {
  const who = (t: { role: string; name?: string }) =>
    `the ${t.role}${t.name ? ` "${t.name}"` : ''}`;
  if ('focus' in a) return `focus ${who(a.focus)}`;
  if ('press' in a) return `press ${a.press}`;
  if ('type' in a) return `type "${a.type.replace(/\n/g, '⏎')}"`;
  if ('hover' in a)
    return a.hover === 'outside' || a.hover === 'corner'
      ? `move the pointer to the page ${a.hover}`
      : `hover ${who(a.hover)}`;
  if ('wait' in a) return `wait ${a.wait} ms`;
  if ('tap' in a) return 'tap the scrim above the sheet';
  if ('scrollTo' in a) return `scroll ${who(a.scrollTo)} to the top of the window`;
  return 'click outside the popup';
}

const isCounted = (e: Expectation): e is Counted => 'hidden' in e || 'exposed' in e;

const countSentence = (e: Counted, who: (t: { role: string; name?: string }) => string) =>
  'hidden' in e
    ? `${who(e.hidden)} is gone`
    : `the accessibility tree holds ${e.count} of ${who(e.exposed)}`;

const clippedSentence = (e: Clipped, who: (t: { role: string; name?: string }) => string) =>
  'scrollsX' in e
    ? `${who(e.scrollsX)} scrolls sideways`
    : `the focus ring of ${who(e.ringInside)} lies inside the box that clips it`;

function expectOf(e: Expectation): string {
  const who = (t: { role: string; name?: string }) =>
    `the ${t.role}${t.name ? ` "${t.name}"` : ''}`;
  if ('focused' in e) return `${who(e.focused)} has focus`;
  if ('focusIn' in e) return `focus is inside ${who(e.focusIn)}`;
  if ('shown' in e) return `${who(e.shown)} is visible`;
  if (isCounted(e)) return countSentence(e, who);
  if ('height' in e)
    return `${who(e.height.of)} is ${e.height.min ?? 0} to ${e.height.max ?? 'any'} px tall`;
  if ('submits' in e) return `the form has been submitted ${e.submits} time(s)`;
  if ('hash' in e) return `the address ends in ${e.hash}`;
  if ('top' in e)
    return `${who(e.top.of)} sits ${e.top.min ?? 'any'} to ${e.top.max ?? 'any'} px from the top of the window`;
  if (isClipped(e)) return clippedSentence(e, who);
  if ('pointerClicks' in e)
    return `${e.pointerClicks} click(s) from a finger or mouse reached the page`;
  return `"${e.timedOut.name}" hides on its own after at least ${e.after} ms`;
}

const keySentence = (row: { do?: readonly unknown[]; expect: unknown; name: string }) => {
  const acts = ((row.do ?? []) as Action[]).map(sentenceOf);
  return `${acts.length ? acts.join(', then ') + ': expect that ' : 'Expect that '}${expectOf(row.expect as Expectation)}`;
};

const boxesHtml = (boxes: RowBoxes[], size: [number, number], pick?: (b: RowBoxes) => boolean) =>
  boxes
    .filter((r) => !pick || pick(r))
    .flatMap((r) =>
      r.boxes.map(
        (b) =>
          `<i class="box" data-row="${r.row}" style="--hue:${hue(r.row)};left:${(b.x / size[0]) * 100}%;top:${(b.y / size[1]) * 100}%;width:${(b.w / size[0]) * 100}%;height:${(b.h / size[1]) * 100}%"><b>${r.row + 1}</b></i>`,
      ),
    )
    .join('');

function pictureSet(page: ComponentPage, viewport: ViewportId): string {
  const light = page.pictures.find((p) => p.viewport === viewport && p.scheme === 'light');
  const dark = page.pictures.find((p) => p.viewport === viewport && p.scheme === 'dark');
  if (!light) return `<p class="muted">No picture of ${viewport} in this run.</p>`;
  const rows = page.rows.filter((r) => r.at.includes(viewport));
  const side = (which: 'story' | 'fixture') => {
    const size = which === 'story' ? light.size : light.fixtureSize;
    const boxes = which === 'story' ? light.storyBoxes : light.fixtureBoxes;
    const over = boxesHtml(boxes, size);
    const lightImg = light[which];
    const darkImg = dark?.[which];
    return `<figure class="fig"><figcaption>${which === 'story' ? 'React story' : 'HTML fixture'}${light.overlay ? ' with the overlay open' : ''}, ${size[0]} by ${size[1]}</figcaption>
<div class="shot"><img class="light" src="../${esc(lightImg ?? '')}" alt="">${darkImg ? `<img class="dark" src="../${esc(darkImg)}" alt="">` : ''}${over}</div></figure>`;
  };
  const touched = new Map(light.storyBoxes.map((b) => [b.row, b.boxes.length]));
  const list = rows
    .map(
      (r) =>
        `<li data-row="${r.index}" style="--hue:${hue(r.index)}">${r.index + 1}. ${esc(r.name)} <span class="muted">${touched.get(r.index) ?? 0} matched</span></li>`,
    )
    .join('');
  return `<div data-group class="figs">${side('story')}${side('fixture')}<ul class="list"><li class="muted">density rows at ${viewport}; hover one</li>${list}</ul></div>`;
}

function valuesHtml(
  want: Record<string, number | string>,
  got: { values: Record<string, number | string>; n: number }[],
): string {
  return Object.entries(want)
    .map(([k, w]) => {
      const bad = got.filter((g) => String(g.values[k]) !== String(w));
      return bad.length === 0
        ? `<span class="ok">${esc(k)} ${esc(w)}</span>`
        : `<span class="bad">${esc(k)} ${esc(w)}, measured ${bad.map((g) => `${esc(String(g.values[k]))}${g.n > 1 ? ' ×' + g.n : ''}`).join(', ')}</span>`;
    })
    .join('<br>');
}

function rowsTable(page: ComponentPage): string {
  if (page.rows.length === 0) return '<p class="muted">The gates file has no density row.</p>';
  const body = page.rows
    .map((r) => {
      const cells = VIEWPORTS.map((v) => {
        const seen = r.seen[v];
        if (!r.at.includes(v)) return `<td class="skip">not measured at ${v}</td>`;
        if (!seen) return '<td class="skip">not in this run</td>';
        const react = seen.react;
        const html = seen.html;
        const main = react ?? html;
        if (!main || seen.skipped) return '<td class="skip">skipped</td>';
        const differ = react && html && JSON.stringify(react.got) !== JSON.stringify(html.got);
        const colour = seen.colour ? `<br>${valuesHtml(seen.colour.want, seen.colour.got)}` : '';
        return `<td>${valuesHtml(main.want, main.got)}${colour}<div class="muted">${main.count} element${main.count === 1 ? '' : 's'}${html && react ? ', both renderings' : ''}${differ ? ', <b class="bad">renderings differ</b>' : ''}</div></td>`;
      }).join('');
      const h = r.history;
      const hist = h
        ? `<span class="hist ${h.edited >= 4 ? 'hot-row' : ''}">edited ${h.edited}×, added ${h.added}×</span>`
        : '<span class="hist">no history</span>';
      return `<tr data-row="${r.index}"><td class="num">${r.index + 1}</td><td>${esc(r.name)}${r.pseudo ? ` <code>${r.pseudo}</code>` : ''}<div class="mono muted">${esc(r.selector)}</div></td>${cells}<td>${hist}</td></tr>`;
    })
    .join('');
  return `<table class="rows"><tr><th>#</th><th>row</th><th>desktop</th><th>tablet</th><th>phone</th><th>edits in git</th></tr>${body}</table>`;
}

const pctBox = (x: number, y: number, w: number, h: number, size: [number, number]) =>
  `left:${(x / size[0]) * 100}%;top:${(y / size[1]) * 100}%;width:${(w / size[0]) * 100}%;height:${(h / size[1]) * 100}%`;

/** The target's own box and the 44 by 44 area centred on it, both outlined on the picture. */
function targetMarks(t: HitTarget, i: number, size: [number, number]): string {
  const color = `--hue:${tone(t)}`;
  const { x, y, w, h } = t.box;
  const area = pctBox(x + w / 2 - 22, y + h / 2 - 22, 44, 44, size);
  return `<i class="area" data-row="${i}" style="${color};${area}"></i><i class="box" data-row="${i}" style="${color};${pctBox(x, y, w, h, size)}"><b>${i + 1}</b></i>`;
}

function targetItem(t: HitTarget, i: number): string {
  const measured = t.hit
    ? `<span class="${t.small ? 'bad' : 'ok'}">${t.hit.width} by ${t.hit.height}</span>`
    : '';
  const state = t.exempt ? '<span class="muted">exempt</span>' : measured;
  const label = esc(t.label.replace(/ hit area$/, ''));
  return `<li data-row="${i}" style="--hue:${tone(t)}">${i + 1}. ${label} ${state} <span class="muted">box ${Math.round(t.box.w)} by ${Math.round(t.box.h)}</span></li>`;
}

/** The hit-area targets of one rendering at one viewport, over the picture when there is one. */
function hitFigure(
  page: ComponentPage,
  viewport: ViewportId,
  rendering: string,
  targets: HitTarget[],
): string {
  const pic = page.pictures.find((p) => p.viewport === viewport && p.scheme === 'light');
  const story = rendering === 'react';
  const src = story ? pic?.story : pic?.fixture;
  const size = story ? pic?.size : pic?.fixtureSize;
  const space = pic?.overlay ? 'viewport' : 'root';
  const marks = size
    ? targets.flatMap((t, i) => (t.space === space ? [targetMarks(t, i, size)] : [])).join('')
    : '';
  const image = src
    ? `<div class="shot"><img src="../${esc(src)}" alt="">${marks}</div>`
    : '<span class="muted">no picture</span>';
  const title = `${viewport}, ${story ? 'story' : 'fixture'}: ${targets.length} targets, ${targets.filter((t) => t.small).length} under 44 by 44`;
  const items = targets.map(targetItem).join('') || '<li class="muted">no target found</li>';
  return `<h3>${title}</h3><div data-group class="figs">${image}<ul class="list">${items}</ul></div>`;
}

function hitSet(page: ComponentPage): string {
  const figures = page.hit
    .filter((h) => h.viewport !== 'desktop')
    .map((h) => hitFigure(page, h.viewport, h.rendering, h.data.targets));
  return figures.join('') || '<p class="muted">The hit-area gate did not run in this run.</p>';
}

const sectionTable = (head: string[], rows: string[], empty: string) =>
  `<table class="rows"><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.join('') || `<tr><td colspan="${head.length}" class="muted">${empty}</td></tr>`}</table>`;

function stripHtml(page: ComponentPage, model: Model): string {
  const mini = (gate: string) =>
    VIEWPORTS.map((v) => {
      const c = page.cells.find((x) => x.gate === gate && x.viewport === v);
      return c
        ? cellHtml(c, page.name, '../').replace(
            `href="../components/${encodeURIComponent(page.name)}.html#`,
            'href="#',
          )
        : '';
    }).join('');
  const rows = model.gates.map(
    (g) =>
      `<tr><th><a href="#${g.id}">${g.id} ${esc(g.title)}</a></th>${mini(g.id)}<td class="num">${secs(page.seconds[g.id] ?? 0)}</td></tr>`,
  );
  return `<table class="matrix"><thead><tr><th class="name">Gate</th><th>D</th><th>T</th><th>P</th><th>time</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
}

function gapsHtml(page: ComponentPage): string {
  const empty = [
    ...new Set(
      page.cells
        .filter((c) => c.state === 'gap')
        .map((c) => `${c.gate} at ${c.viewport}: ${c.note}`),
    ),
  ];
  const items = [
    ...empty.map(
      (t) =>
        `<li>${esc(t)}<span class="how">derived from the plan and the gates file: no check is planned here</span></li>`,
    ),
    ...page.gaps.map(
      (g) => `<li>${esc(g.text)}<span class="how">derived from ${esc(g.how)}</span></li>`,
    ),
  ];
  return `<h2 id="gaps">Where nothing is checked (${items.length})</h2><ul class="gap-list">${items.join('') || '<li class="muted">none found</li>'}</ul>`;
}

const failuresHtml = (page: ComponentPage) =>
  page.failures.length
    ? `<h2>Failing checks</h2>${page.failures.map((f) => `<details open><summary class="bad">${esc(f.key)}</summary><pre>${esc(f.errors.join('\n---\n'))}</pre></details>`).join('')}`
    : '';

function keyboardHtml(page: ComponentPage): string {
  const tables = page.keyboard.filter((k) => k.rendering === 'react');
  if (tables.length === 0) return '<p class="muted">No keyboard table in the gates file.</p>';
  return tables
    .map((k) => {
      const items = k.data.rows.map(
        (r) =>
          `<li class="${k.failedRows.includes(r.name) ? 'bad' : ''}"><b>${esc(r.name)}.</b> ${esc(keySentence(r))}.</li>`,
      );
      const name = k.data.table === 'phoneKeyboard' ? 'phone table' : 'keyboard table';
      return `<h3>${k.viewport}: ${name}, run on the story, the fixture and the fixture inserted after load</h3><ol class="keys">${items.join('')}</ol>`;
    })
    .join('');
}

function parityHtml(page: ComponentPage): string {
  const rows = VIEWPORTS.filter((v) => page.worstRatio[v] !== undefined).map((v) => {
    const cells = page.parityCells[v] ?? [];
    const by = page.input.parityCells ? ` (<code>${esc(page.input.parityCells)}</code>)` : '';
    return `<tr><td>${v}</td><td class="num">${pct(page.worstRatio[v])}</td><td>${cells.length} cells compared one by one${by}</td></tr>`;
  });
  return `<h2>Parity (G1)</h2>${sectionTable(['viewport', 'worst differing pixels over every theme', ''], rows, 'not in this run')}<p class="muted">The limit is 0.1% of pixels.</p>`;
}

function axeHtml(page: ComponentPage): string {
  const rows = page.axe.map((a) => {
    const d = a.data;
    const run = d.passed.length + d.violated.length + d.incomplete.length;
    const scope = `${esc(d.scope.include ?? 'whole page')}${d.scope.exclude.length ? ', excluding ' + esc(d.scope.exclude.join(', ')) : ''}`;
    return `<tr><td>${a.viewport}</td><td>${a.rendering}</td><td>${run} run (${d.violated.length} violated, ${d.incomplete.length} incomplete), ${d.inapplicable.length} not applicable</td><td class="num">${d.nodes}</td><td class="mono">${scope}</td></tr>`;
  });
  const off = page.axe[0]?.data.disabled ?? [];
  const list = off.map((d) => `<li><code>${esc(d.rule)}</code>: ${esc(d.reason)}</li>`).join('');
  return `<h2 id="G2">Accessibility scope (G2)</h2>${sectionTable(['viewport', 'rendering', 'rules', 'elements examined', 'scope'], rows, 'not in this run')}${off.length ? `<p>Rules switched off, from <code>gates/axe-rules.ts</code>:</p><ul>${list}</ul>` : ''}`;
}

function guestHtml(page: ComponentPage): string {
  const guest = page.guest.map((g) => {
    const ex = g.data.exceptions ?? [];
    const note = ex.length
      ? `; ${ex.length} reviewed exceptions: ${esc(ex.map((e) => `${e.selector} (${e.props.join(', ')})`).join('; '))}`
      : '';
    const what = g.data.what === 'slots' ? 'slots filled' : 'package elements';
    return `<tr><td>${esc(g.rendering)}</td><td>${g.data.compared} ${what}</td><td class="num">${g.data.props}</td><td>${esc(g.state)}${note}</td></tr>`;
  });
  const source = page.source.map(
    (s) =>
      `<tr><td>${esc(s.what)}</td><td>${esc(s.data.looks.join('; '))}</td><td class="num">${s.data.scanned ?? ''}</td><td class="num">${s.data.found}</td><td>${esc(s.state)}</td></tr>`,
  );
  const slots = page.input.slots.length
    ? `<p>Slots, where the product's content goes and the guest gate expects nothing of the package's: <code>${esc(page.input.slots.join(', '))}</code></p>`
    : '';
  return `<h2 id="G8">Guest mode (G8), content security (G3), coverage (G5)</h2>${slots}${sectionTable(['rendering', 'compared', 'properties', 'result'], guest, 'not in this run')}<div style="height:8px"></div>${sectionTable(['check', 'looks for', 'scanned', 'found', 'result'], source, 'not in this run')}`;
}

function pendingHtml(page: ComponentPage): string {
  if (page.pending.length === 0) return '<p class="muted">Nothing on the pending list.</p>';
  const items = page.pending.map((p) => {
    const where = p.entry.renderings ? ` (${esc(p.entry.renderings.join(', '))})` : '';
    const found = Object.entries(p.found)
      .map(([v, n]) => `${v} ${n ?? '?'}`)
      .join(', ');
    return `<li><b>${esc(p.entry.gate)}</b> at ${esc(p.entry.viewports.join(', '))}${where}: ${esc(p.entry.reason)}${p.ran ? ` <span class="muted">found: ${found}</span>` : ''}</li>`;
  });
  return `<ul>${items.join('')}</ul>`;
}

function componentPage(page: ComponentPage, model: Model): string {
  const pictures = VIEWPORTS.map((v) => `<h3>${v}</h3>${pictureSet(page, v)}`).join('');
  const reason = page.reason ? `<p>React only: ${esc(page.reason)}</p>` : '';
  const problems = page.input.problems
    ? `<p class="bad">${esc(page.input.problems.join('; '))}</p>`
    : '';
  const body = `<p><a href="../index.html">All components</a></p>
<h1 style="font-size:20px;margin:0 0 6px">${esc(page.name)} <span class="pill-n">${esc(page.kind)}</span></h1>
${reason}${problems}${stripHtml(page, model)}${failuresHtml(page)}${gapsHtml(page)}
<h2 id="G1">Pictures with the density rows drawn on them (G1, G6)</h2>
<p class="muted">Each outline is an element a density row matched, numbered by row. An element with no outline is touched by no row. Hover a row in the list to isolate it. Pictures are the default theme; use the light and dark buttons above.</p>
${pictures}
<h2 id="G6">Density rows: expected and measured (G6)</h2><div id="rows">${rowsTable(page)}</div>
${parityHtml(page)}
<h2 id="G7">Keyboard (G7)</h2>${keyboardHtml(page)}
<h2 id="G9">Hit areas (G9)</h2><p class="muted">Each dashed square is the 44 by 44 area centred on a target. Green targets pass, red ones fall short.</p>${hitSet(page)}
${axeHtml(page)}${guestHtml(page)}
<h2>Pending list</h2>${pendingHtml(page)}`;
  return shell(page.name + ' gates', '../', body, model);
}

/** The files of the map: path relative to the map folder, and contents. */
export function renderMap(model: Model): Map<string, string> {
  const files = new Map<string, string>();
  files.set('index.html', overview(model));
  for (const page of model.components) {
    files.set(`components/${page.name}.html`, componentPage(page, model));
  }
  return files;
}
