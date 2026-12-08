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

| File                 | Purpose                                                                    |
| -------------------- | -------------------------------------------------------------------------- |
| `<Name>.tsx`         | React component. Variants are typed props.                                 |
| `<Name>.module.css`  | Styles. Class `root` becomes `os-<name>`, class `x` becomes `os-<name>-x`. |
| `<Name>.stories.tsx` | `Default` and `AllVariants` stories.                                       |
| `<Name>.html`        | Plain-HTML fixture. The parity gate compares it with `AllVariants`.        |
| `<Name>.gates.ts`    | Density rows, and `reactOnly` with a reason when there is no fixture.      |
| `index.ts`           | Public exports of the component.                                           |
| `src/index.ts` line  | `export * from './components/<Name>';`, kept sorted.                       |

The coverage gate fails a folder that lacks `<Name>.gates.ts`, `index.ts`, the export line, either story, or both a fixture and a `reactOnly` reason.

## Stories

- [ ] `Default` renders from args, with controls.
- [ ] `AllVariants` is a `specimen-grid` with rest, hover, pressed, focus and disabled columns where they apply.
- [ ] Each cell carries `data-state`. `parameters.pseudo` forces hover, pressed and focus on it.
- [ ] No inline styles. The CSP gate fails a `style` attribute.
- [ ] A grid with no interactive states sets `interactive: false` in `<Name>.gates.ts`.
- [ ] A grid of small specimens sets `parityCells`, so parity also compares each cell.

## Fixture

- [ ] Same DOM as the `AllVariants` story, with the `os-*` class names.
- [ ] No `style` attribute, `<style>` or `<script>`.
- [ ] Icons come from the sprite, as in `<svg class="os-icon" aria-hidden="true"><use href="/dist/icons.svg#bell"></use></svg>`.

## CSS

| Rule            | Example                                                                      |
| --------------- | ---------------------------------------------------------------------------- |
| State selectors | `.root:disabled, .root[aria-disabled='true'], .root[data-disabled]` together |
| Tokens only     | `color: var(--text)`. Stylelint rejects colour literals and `--k-*` reads.   |
| Variants        | Prop `variant="quiet"` renders `data-variant="quiet"`. CSS keys on that.     |

## Density

Overlays declare an `open` step and a `keyboard` table in `<Name>.gates.ts`. See [plain HTML](plain-html.md).

Add a row to `<Name>.gates.ts` for every fixed size the [design language](design-language.md) names, such as height, padding, radius or type size. The density gate measures each row in every theme and scheme, in both renderings.

## Gates

| Task                            | Command                                                 |
| ------------------------------- | ------------------------------------------------------- |
| Run the gates                   | `make gates`                                            |
| Run them beside another tree    | `GATES_PORT=4841 make gates`                            |
| Set the worker count            | `GATES_WORKERS=2 make gates` (default: half the cores)  |
| List every check the suite runs | `make list-checks`                                      |
| After a class or token change   | `make update-public-api`, then commit `public-api.lock` |
| After a merge                   | `make update-public-api`                                |

The gates run one test per component. It walks all twelve theme and scheme pairs on one story page and one fixture page. Every gate on a pair is a named step. A red line names the gate, component, rendering and pair, for example `G2 axe | IconButton | html | review/dark`, and one failing pair does not hide the others. `make list-checks` prints every gate, component, rendering, theme and scheme the suite checks. After a run, `node gates/list-checks.ts --verify gates/.out/results.json` fails when a planned check did not run.

`make check-public-api` fails when the built stylesheet adds or removes a class or a custom property without a matching lock.
