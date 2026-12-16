# Adding a component

Start every component with the scaffold. It writes a skeleton that passes `make ci`.

```sh
pnpm new-component DatePicker Forms
make update-public-api
make ci
```

The category is one of Forms, Feedback, Overlays, Navigation or Data Display.

## Files

Every fact about a component lives in its folder. Only [`src/index.ts`](../src/index.ts) and [`public-api.lock`](../public-api.lock) are shared. Both merge by union, so parallel branches do not conflict there.

| File                 | Purpose                                                                                         |
| -------------------- | ----------------------------------------------------------------------------------------------- |
| `<Name>.tsx`         | React component. Variants are typed props.                                                      |
| `<Name>.module.css`  | Styles. Class `root` becomes `os-<name>`, class `x` becomes `os-<name>-x`.                      |
| `<Name>.stories.tsx` | `Default` and `AllVariants` stories.                                                            |
| `<Name>.html`        | Plain-HTML fixture. The parity gate compares it with `AllVariants`.                             |
| `<Name>.gates.ts`    | Density rows, forced `states`, `slots`, and `reactOnly` with a reason when there is no fixture. |
| `index.ts`           | Public exports of the component.                                                                |
| `src/index.ts` line  | `export * from './components/<Name>';`, kept sorted.                                            |

The coverage gate fails a folder that lacks `<Name>.gates.ts`, `index.ts`, the export line, either story, or both a fixture and a `reactOnly` reason. It also fails a density selector that does not name the component's class.

## Stories

- [ ] `Default` renders from args, with controls.
- [ ] `AllVariants` is a `specimen-grid` with a column for each state the component really has.
- [ ] Each cell carries `data-state`. `parameters.pseudo` forces the declared states on it.
- [ ] The states are declared in `<Name>.gates.ts`. See [States](#states).
- [ ] No inline styles. The CSP gate fails a `style` attribute.
- [ ] No decorator on the story meta. A meta decorator also wraps `AllVariants`, so the story gains markup the fixture lacks and parity fails. Put a decorator on `Default` only.
- [ ] A grid of small specimens sets `parityCells`, so parity also compares each cell.

## Fixture

- [ ] Same DOM as the `AllVariants` story, with the `os-*` class names.
- [ ] No `style` attribute, `<style>` or `<script>`.
- [ ] Icons come from the sprite, as in `<svg class="os-icon" aria-hidden="true"><use href="/dist/icons.svg#bell"></use></svg>`.

## CSS

| Rule            | Example                                                                       |
| --------------- | ----------------------------------------------------------------------------- |
| State selectors | `.root:disabled, .root[aria-disabled='true'], .root[data-disabled]` together  |
| Tokens only     | `color: var(--os-text)`. Stylelint rejects colour literals and `--k-*` reads. |
| Variants        | Prop `variant="quiet"` renders `data-variant="quiet"`. CSS keys on that.      |

## Ownership

An element is the package's when the package renders it. Such an element carries an `os-*` class, or the component always renders it as part of itself. The `th` and `td` of an `os-table` and the `use` of an `os-icon` are examples. An element the product passes in, as `children` or another `ReactNode` prop, is the product's.

- A module rule matches only package elements. Write `.root th`, never `.body > p` or `.end > button`. To style a package component placed in a slot, match its class, as in `.end > button:where([class^='os-'], [class*=' os-'])`.
- The package sets no non-inherited property on a product element. That rules out margin, padding, list style, box sizing, border, outline, text decoration and colour. Font and colour that flow down from a package element are fine.
- What a package element needs comes from its own class. [`scope.css`](../src/styles/scope.css) gives every element with an `os-*` class the element defaults (no heading margin, no list marker, `border-box`, link colour, focus ring) at zero specificity. A part with no class, such as a table cell, gets what it needs from the component's module.
- Global element defaults live in [`base.css`](../src/styles/base.css), which only a product built entirely from the package loads.
- Declare every element whose children the product passes in under `slots` in `<Name>.gates.ts`, as in `slots: ['.os-panel-body', '.os-panel-foot']`.

## States

A state is a fact about the component. Declare it in `<Name>.gates.ts` only when the component has it.

```ts
states: ['hover', 'pressed', 'focus'],
```

`states` lists the forced states the `AllVariants` grid shows, from `hover`, `pressed` and `focus`. Leave it out for a static component, because the default is an empty list. Most components are static.

The gate forces exactly the declared states, on the story and on the fixture. It fails in two cases.

- A declared state has no `data-state` cell.
- The grid has a `data-state="hover"`, `"pressed"` or `"focus"` cell the component does not declare.

`rest`, `disabled`, `invalid`, `selected` and `current` need no declaration, because nothing is forced for them.

Declare only what a user can do. A button, link, tab, checkbox, switch and selectable row can be hovered, pressed and focused. A text field and a select can be hovered and focused. Pressing a text field only puts the caret in it, and pressing a select opens its list, so neither gets a pressed fill. Do not add a state to satisfy the gate.

## Density

Overlays declare an `open` step and a `keyboard` table in `<Name>.gates.ts`. See [plain HTML](plain-html.md).

In a `keyboard` table, a key that opens or closes the overlay ends its row. The next row expects the state the next key needs, such as focus on the first item or back on the trigger. A React overlay moves focus a few milliseconds after the key. A second key in the same row can land on the old element. The table then fails only under load.

Add a row to `<Name>.gates.ts` for every fixed size the [design language](design-language.md) names, such as height, padding, radius or type size. The density gate measures each row on the geometry pairs, in both renderings. A row with `color`, `background` or `edge` also has that colour read on every pair, by the colour check of the same gate (see Pairs).

- A row measures every element its selector finds. One element that differs fails the row, and the message says which one.
- `border` and `padding` take one number for all four sides. They also take an object that names only the sides that matter, such as `border: { bottom: 2 }` for the rule under table column heads.
- `color`, `background` and `edge` take the name of a token without its prefix, as in `background: 'primary'`. A row never holds a colour literal. `color` is the text colour and `background` the background colour. The gate resolves the token in the page and compares it with what the element computes. A theme that changes the token changes both sides. A variant that differs from its siblings only by its fill, such as a primary button, needs its own row.
- `edge` is for the edges the look draws as rings in `box-shadow`, not as borders. It passes when the computed shadow has a ring layer in the token's colour. A ring layer has no offset, no blur and a spread above zero, inset or not. A ring of the wrong token fails, and the message lists the colours of the rings the element does draw. The check does not read a ring's width. It ignores layers that are not rings. An invalid field is a case for `edge: 'bad'`.
- `onTop: true` checks that nothing painted later covers the centre of each element, such as the tick drawn over a checkbox. It hit-tests the centre with the element taking hits for the test.
- A selector must contain the component's class, such as `.os-input[data-size="md"]`. A bare `[data-size="md"]` also matches a component nested in the story.
- A selector that must skip some elements says so, such as `.os-icon[data-glyph="bell"]:not(.specimen-zoom *)`.

## Alignment

Add an `align` row to `<Name>.gates.ts` for every shape the component lines up, typed by [`gates/align.ts`](../gates/align.ts). The alignment gate, G10, measures each row on the geometry pairs, in both renderings, at every viewport. It reads bounding boxes and text ranges, and every offset must be within 0.5px.

- `centred` is for a control whose only content is one glyph, such as an icon button, a menu trigger or a close button. The glyph's centre is the control's centre. `axis: 'y'` reads only the vertical centre, for a glyph at one end of a field.
- `on-text` centres a leading glyph, checkbox, avatar or status dot in a row on the first line of the row's label. A label that wraps keeps its mark on the first line.
- `bar` holds the items of a toolbar or a row of actions on one centre line. The gap between neighbours sits on the 4px scale. `freeGaps` gives the reason a bar spreads its items apart.
- `column` lines up the content of a table's head cell and body cells on the start edge. Where the body aligns to the end, they share the end edge. A cell's content is its text, its leaf elements and any box it paints, such as a tag. `content` names what to measure instead, such as the checkbox of a selection column.
- A row's main selector contains the component's class, as for density. `at` limits a row to the viewports where the shape shows, such as a key hint that a finger never sees.
- A row that finds nothing visible fails, so a row cannot pass by matching nothing.

## Touch

A coarse pointer re-values the size tokens. See [Touch and width](design-language.md#touch-and-width).

- [ ] Sizes come from the size tokens, never a literal. A component that reads them follows a finger without a rule of its own.
- [ ] An input, select or text area sets its text with `--os-text-field`.
- [ ] Each density row whose size changes under a coarse pointer states it, as in `coarse: { height: 36, fontSize: 15, lineHeight: 20 }`. The tablet and phone runs measure the row against it.
- [ ] An overlay that becomes a bottom sheet states its phone geometry. `phone: { width: 390, padding: … }` gives the values the phone run measures instead. `at: ['phone']` limits a row to the phone, `bottom` measures the gap to the bottom of the window, and `pseudo: '::after'` measures the grabber.
- [ ] An overlay whose keys behave differently as a sheet declares a `phoneKeyboard` table. The keyboard gate runs it at the phone viewport. `{ tap: 'scrim' }` taps the scrim above the sheet with a finger.
- [ ] Every target takes a 44 by 44 tap under a coarse pointer. The hit-area gate, G9, finds each button, link, field, tab, menu item and focusable element, and probes from its centre where a tap lands. A target that may stay small goes under `hitAreaExceptions` in `<Name>.gates.ts`, with the selector and the reason, such as a link inside a sentence.

[`gates/pending.ts`](../gates/pending.ts) lists checks known to fail until a later change lands. Each still runs. An entry whose check starts to pass fails the run, so the change that fixes a component removes its entry.

## Gates

| Task                            | Command                                                                                                |
| ------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Run the gates                   | `make gates`                                                                                           |
| Run the gates for one component | `make gates G=Input`                                                                                   |
| Run one component, one gate     | `pnpm exec playwright test -c gates/playwright.config.ts -g Input`                                     |
| Run one viewport                | `pnpm exec playwright test -c gates/playwright.config.ts --project phone`                              |
| Run them beside another tree    | `GATES_PORT=4841 make gates`                                                                           |
| Set the worker count            | `GATES_WORKERS=2 make gates` (default: half the cores)                                                 |
| List every check the suite runs | `make list-checks`                                                                                     |
| See what the gates check        | `make gate-map` after a run, then open `gates/.out/map/index.html`                                     |
| See where the gate time goes    | `node gates/profile.ts` after a run; `make ci SHELL=$PWD/scripts/timed-shell.sh` adds the build phases |
| After a class or token change   | `make update-public-api`, then commit `public-api.lock`                                                |
| Check the glyph rule            | `make check-glyphs`                                                                                    |
| After a merge                   | `make update-public-api`                                                                               |

While you work on a component, run `make gates G=Name`. To name several, join the names with a bar, as in `make gates G='Table|List'`. It builds, then runs every gate at every viewport for the named components only, with the same `GATES_WORKERS` and `GATES_PORT`. Run `make ci` once before you hand the work over, since only it checks every component, the contrast gate and the screens. Add `V=phone` (or `tablet`, `desktop`) to run one viewport only, as in `make gates G=Dialog V=phone`, when a change can only show there.

The gates run as three Playwright projects, one per viewport in [`gates/env.ts`](../gates/env.ts). Desktop is 1280 by 900 with a mouse. Tablet is 820 by 1180 and phone 390 by 844, both with a finger. A test proves each page sees its width and pointer. Per viewport, the gates run one test per component on one story page and one fixture page. After the first pair, the gates change the theme and scheme of the open pages. They do not load the pages again. A component with an open overlay loads each pair fresh. On desktop it walks twelve theme and scheme pairs, and each gate runs on the pairs its kind needs (see Pairs). On tablet and phone it walks the default theme in light and dark for every gate. Contrast, coverage and the source checks run on desktop only. The keyboard runs on desktop, and a `phoneKeyboard` table on phone. The hit-area gate runs on tablet and phone only. Every gate on a pair is a named step. A red line names the gate, component, rendering, pair and viewport, for example `G2 colour | IconButton | html | review/dark | desktop`, and one failing pair does not hide the others. `make list-checks` prints every gate, component, rendering, theme, scheme and viewport the suite checks. After a run, `node gates/list-checks.ts --verify gates/.out/results.json` fails when a planned check did not run.

### Pairs

Geometry does not change with the theme, so the gates that measure it do not repeat on every theme. `PAIR_SCOPE` in [`gates/checks.ts`](../gates/checks.ts) names the pairs each gate kind walks. The plan and the specs both read it, so `make list-checks` and the gate map show the counts with no special case.

- Geometry gates run on `GEOMETRY_PAIRS` in [`gates/env.ts`](../gates/env.ts) on desktop. The pairs are default light, moor light and moor dark, 3 of the 12. The gates are G1 parity, G2 axe, G3 csp-load and G6 density.
- Colour gates run on all twelve pairs. They are G2 colour, G4 contrast and G6 colour. G6 colour reads the colour of every density row that names a token, such as `color: 'muted'`, `background: 'primary'` or `edge: 'bad'`. A row is measured for its sizes on the geometry pairs and for its colours on every pair.
- Axe is split by what a rule reads. A rule is a colour rule when axe tags it `cat.color`. In the pinned axe-core these are `color-contrast`, `color-contrast-enhanced` and `link-in-text-block`. G2 colour runs them on every pair. G2 axe runs every other rule on the geometry pairs, since no other rule's result changes with the theme or scheme. A test fails when a rule outside the list has a check whose source reads a colour, such as after an axe upgrade. Run `node gates/axe-pairs.ts Button Dialog` to see the same on a real page. It runs every rule on all twelve pairs of the named components, in both renderings. It exits 1 when a rule outside the colour rules gives a different result on one pair. Run it after an axe upgrade or when a story changes shape. It takes about a minute for each component.
- A pair earns its place by a knob. The geometry knobs are `--k-font-text`, `--k-font-title`, `--k-title-serif`, `--k-density`, `--k-font-mono`, `--k-radius`, `--k-title-size`, `--k-title-weight`, `--k-weight-text` and `--k-weight-strong`, the `geometry` list of `KNOBS` in [`gates/env.ts`](../gates/env.ts). Only moor sets any of them, `--k-font-title` and `--k-title-serif`, which change the title face and the title and display sizes. So moor runs in light and dark, and the default theme stands for every theme that sets colour knobs only. Light and dark differ in colour only.
- A test fails when a theme sets a geometry knob without both its schemes in `GEOMETRY_PAIRS`. It also fails when a knob in the lock is in neither list in `KNOBS`. A new knob is classed there first.

The guest gate, G8, loads every fixture in a hostile host page without base.css, in both load orders. It reads the registry, so a new component with a fixture is covered when it lands. It compares the computed values of every package element with the plain fixture page. For a component with `slots`, it also puts a paragraph, heading, list, link, button and text input in each slot. It puts the same content in a plain host element outside the package, which inherits what the slot hands down. Every non-inherited property of the two copies must match, focus ring included. A difference the design intends goes under `guestExceptions` in `<Name>.gates.ts`, with the selector, the properties and the reason.

`make check-public-api` fails when the built stylesheet adds or removes a class or a custom property without a matching lock.

A component timer, such as the toast dismiss timer, keeps running while the runner sits between rows. No action can make sure the runner reaches the overlay in time. Run the rows that are not about the timer against an overlay with no timer, such as a toast stack with `data-timeout="0"`. Check the timer with a `timedOut` row. The page records when the overlay opened, when it hid, and how long the pointer or focus held it. A slow runner then makes the row slower, never red. `GATES_STEP_DELAY=1500` holds the runner before each row, and `GATES_CHECK_DELAY=5200` holds it between a row's actions and its check, as a loaded host does. Run the table with both to find rows that race a timer.

## The gate map

A run tells you pass or fail. `make gate-map` shows what each gate looked at. You can then judge whether a gate earns its time, and see what nothing checks.

It reads the last run, `gates/.out/results.json`, and writes a static site to `gates/.out/map/`. Open `gates/.out/map/index.html` from the file system, or serve the folder from any static host.

```sh
make gates G='Button|Dialog' V=desktop
make gate-map
make gates G='Button|Dialog' V=phone
make gate-map
```

The map keeps each run it is given, with its pictures, because the next run clears `gates/.out/results`. Run `make gate-map` right after each run. Runs at different viewports join into one map, and a later run replaces an earlier one check by check. `make gate-map FRESH=1` forgets the kept runs first.

A partial run is fine. The overview says which part of the plan it covered. Components it did not touch read as planned and grey.

How to read it:

- **Overview.** One card per gate kind, G1 to G10. Each has one sentence on what it asserts and what it stands on. Each also has the checks in the plan, how many passed, failed and sit on the pending list, and the seconds in this run.
- **Matrix.** Components run down and gate kinds across, split into desktop, tablet and phone. A cell shows checks run and seconds, coloured by result, and links to the component page. A hatched cell marked _gap_ is a place a gate could apply and nothing is checked. Hover it for the reason. A dot is not applicable by design, because the plan puts that gate at other viewports.
- **Where nothing is checked.** Every gap is derived from the code, never from a hand-kept list. A matrix cell is a gap when the plan has no check for a component that could have one. Examples are no density row, no keyboard table on a fixture with interactive elements, and no phone table on an overlay. A component page lists more. One is a class the stylesheet defines that no density row selects. Another is a `data-*` attribute or value in the fixture that no row names. A third is a fixture with interactive elements where the hit-area gate found no target. The page says how each was derived.
- **Component page.** It shows the story and the fixture at each viewport, with every density row drawn on the picture and numbered. The elements no row touches stand out. Below it are the row table with expected and measured values at three viewports and the keyboard rows as sentences. It also draws the hit-area targets with their 44 by 44 areas. It also has the parity ratio, the axe scope with the rules switched off, the pending entries with their reasons, and the time by gate.
- **Cost of change.** This comes from the git history of the gates files. It shows how often each row's expected value was edited as against added, and the rows edited most. It also lists the numbers many rows state, since a token change has to touch each of them.

Each gate attaches what it looked at to its test, as JSON, and as screenshots for the default theme in light and dark. [gates/gate-data.ts](../gates/gate-data.ts) defines the shape. [gates/map/model.ts](../gates/map/model.ts) turns a report and the plan into the page model. [test/gate-map.test.mjs](../test/gate-map.test.mjs) covers that step.
