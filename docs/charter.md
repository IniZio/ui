# Charter

## Objective

One design system for several products. Product teams write screens. They do not rebuild buttons, palettes or dark mode.

Done means all of these hold.

- A product adopts the system with one dependency and one theme file of at most 15 declarations.
- Every theme passes 4.5:1 text contrast in light and dark. Focus rings, invalid edges and marks that alone carry meaning pass 3:1. CI enforces it.
- React and plain HTML render each component from the same stylesheet. CI fails above 0.1% differing pixels.
- Three products adopt it and delete their own tokens and primitives. They are a review tool (the pilot), an artifact host and moor.

The Authgear portal and a document-workflow app are references only. They show which components are needed and how far an accent must stretch. They are not adoption targets.

## Why

Each product built its own system. Surveyed 2026-12-08.

| Product | Role | Rendering | Styling | Primitives | Drift |
|---|---|---|---|---|---|
| Artifact host | adopts | Inertia React 19, HTML viewers from strings | Tailwind 4 | shadcn on Radix | Generated token set, design language redone once |
| Review tool | adopts, pilot | React 19 SPA | Tailwind 4 | shadcn on Base UI | Chart and brand tokens defined twice with different values |
| moor | adopts | Go templ, htmx, no node step for CSS | Tailwind 4 standalone binary | none | CSS stack replaced three times in four weeks, no dark mode |
| Authgear portal | reference | React 18 SPA | Tailwind 3, 240 CSS Modules | Radix Themes | Four colour systems, 23 distinct radii |
| Document-workflow app | reference | React 19 SPA | Tailwind 4 | shadcn on Radix | Arbitrary colour classes throughout, many distinct radii, glow tokens |

Three of them converged on compact layouts without coordination. The default stays compact. Every product shares one base look, one white pane inset on a near-white page.

## Shape

```mermaid
flowchart LR
  K["theme knobs<br/>themes/product.css"] --> T["semantic tokens<br/>tokens.css"]
  T --> M["one CSS Module per component"]
  M --> S["os.css<br/>stable os-* class names"]
  S --> R["React components on Base UI"]
  S --> H["plain HTML, Go templ"]
```

A product theme sets knobs only. Tokens derive from knobs. Components read tokens only. The block above is the moor fixture. It sets a warm temperature and a serif title face.

```css
@layer os.tokens {
  :root[data-theme='moor'] {
    --k-hue: 85;
    --k-chroma: 0.008;
    --k-font-title: 'Newsreader', Georgia, serif;
    --k-title-serif: 1;
  }
}
```

## Decisions

| # | Decision | Reason |
|---|---|---|
| 1 | Base UI primitives. One CSS Module beside each component. No Tailwind in system source. | Structure stays lintable per component. The Authgear portal already uses CSS Modules. |
| 2 | A theme holds knobs only. They set the temperature (neutral hue and chroma), the accent hue, the primary fill, the title face and the text face. 2026-12-16: decision 24 adds density, and decision 25 adds the mono face, radius, title scale, text weight and canvas chroma. | Prototype themes needed 7 to 11 declarations. Adopted libraries needed 43 to 58. |
| 3 | Tokens derive from knobs with `oklch()` relative colour and `light-dark()`. No second dark block. | Five themes passed contrast in both schemes with no per-theme tuning. |
| 4 | The built stylesheet uses deterministic `os-*` class names. They are a public contract. | moor renders HTML from Go templates. |
| 5 | Every rule sits under one cascade layer, `os`, split as `os.base, os.tokens, os.components`. Product CSS stays unlayered, or orders `os` with one `@layer` line. | A product override wins without `!important`. |
| 6 | Variants are typed props that render data attributes. | CSS selects one vocabulary for React and HTML. |
| 7 | Compact defaults. Text is 13/18 in rows and 13/20 in prose, in Inter. Controls are 28px, small controls 24px, text inputs in a form 32px, rows 36px. Radius steps are 3, 4, 6, 8 and 12px for every theme. See decision 24 for density. | Three products chose compact sizes independently. The numbers come from the design language. |
| 8 | One versioned package. No copy-in registry. 2026-12-13: decision 22 adds how a product extends it. | Copy-in produced five diverging copies. |
| 9 | Light and dark are both required for every theme. | moor shipped without dark. Two products hand-tuned dark contrast. |
| 10 | Storybook is the registry. Every component ships with stories that follow one Storybook standard: fixed sidebar groups, `Default` with controls, `AllVariants`. | Designers already review Storybooks that way. |
| 11 | Out of scope: Figma sync, token export formats, marketing pages, terminal UI. Decision 19 brings phone and tablet in. | No product in the survey needs them from this system. |
| 12 | Plain HTML overlays use the platform first: native `<dialog>` with invoker commands, `popover`, and CSS anchor positioning. One small script fills the gaps: menu arrow keys, dialog Tab wrap, tabs, tooltip timing and toast timeout. | A prototype measured three approaches against Base UI with real keys. This one passed every check at about 1 KB of script. The shipped script is 5.7 KB minified, 2.1 KB gzip, because it matches the full Base UI keyboard behaviour of five components. Platform alone failed tabs, the focus wrap and the toast timer. A script alone rebuilt the top layer by hand. |
| 13 | Plain HTML overlays need Chrome 135, Firefox 147 or Safari 26.2. React rendering has no such floor. | Invoker commands and anchor positioning arrived in those versions. |
| 14 | 2026-12-11. One base look, Graphite, for every product. The moor fixture is the same look with a warm temperature and serif page titles. | The direction came from a measured comparison of well-made products, after three looks were rejected. 2026-12-16: products keep this base and add their own identity through density and identity parts (brand row, version stamp, thumbnails); see the decision just added. |
| 15 | 2026-12-11. A field's resting edge is a faint ring and is not held to 3:1. Its focus ring and invalid edge are. 2026-12-12: the owner accepted this for an unchecked box and a switch that is off as well; their resting edges sit near 1.2:1. | The label and its place identify a field, a box or a switch. A faint edge keeps them in the soft look; the state that needs finding, focus or an error, keeps 3:1. |
| 16 | 2026-12-11. Faces are Geist for text, Geist Mono for code and Newsreader for serif titles. Decision 18 moves text to Inter. | One sans and its mono match the chosen look. The serif serves a warm fixture's page titles. |
| 17 | 2026-12-12. Flat rings are replaced by two families of layered texture, raised and recessed, at a lower amplitude. | Flat rings read as unfinished on dense screens, and a softer texture tells a control from its ground without noise. |
| 18 | 2026-12-12. Type moved to Inter at lighter weights: 400 for text and controls, 480 for labels, 560 for headings. | The lighter, softer face reads calmer at 13px and pairs with the softer texture. |
| 19 | 2026-12-12. Phone and tablet are in scope. Layout follows the width: phone under 640px, tablet from 640 to 1023px. Sizes follow the pointer: a coarse pointer gets touch sizes and 44px hit areas at any width. | The owner asked how the look adapts on mobile and accepted the adapted layouts. |
| 20 | 2026-12-12. The package publishes to GitHub Packages first, under the owner's scope. npm comes later with the same name. | A product can install it as soon as the repository exists. Moving to npm later changes one registry line. 2026-12-13: a release also attaches the tarball to its GitHub release and publishes to npm when the `NPM_TOKEN` secret is present, because GitHub's registry asks for a token even for a public package. 2026-12-13: the package is `@iniz/ui` on npmjs.com, and the GitHub Packages route is dropped because that registry requires the owner's scope and a token even for public packages. |
| 21 | 2026-12-12. Geometry gates run on the pairs that cover every geometry knob. Colour gates run on every pair. | The gate map showed geometry measured twelve times for no new information. |
| 22 | 2026-12-13. A product extends the package in four lanes, chosen by need. It themes or overrides, composes from exported parts and tokens, ejects one component with a version stamp, or sends a pull request whose build it installs at once from its pkg.pr.new URL. See [extending.md](extending.md). | A product that waits on a release is slower than one that copies code in. A stamped copy is as fast as copy-in and keeps the upgrade path, because the stamp gives the merge its base. |
| 23 | 2026-12-13. A density row can read a background colour and a ring edge by token, and the colour gate checks both on every pair. Axe is split by what a rule reads. The colour rules run on every pair and the other rules on the geometry pairs. | Primary and destructive fills, invalid edges and badge and tag hues had no check. On ten components, twelve pairs and both renderings, no rule outside the colour rules gave a different result between pairs. The split cut axe time on that run from 64.7 s to 59.1 s, since page setup and contrast stay on every pair. |
| 24 | 2026-12-16. A theme may set density. `--k-density: 1` gives 28px rows, 24px nav rows and table heads, 26px menu items and a 36px toolbar on a fine pointer. Touch sizes do not change. | A file-browser product's owner chose compact rows from a rendered bench; a task product keeps the regular sizes. |
| 25 | 2026-12-16. A theme may also set eight more knobs. `--k-font-mono` is the mono face. `--k-radius` runs from 0 to 1: at 1 controls are 10px, sheets and cards 14px, the pane and dialogs 16px, marks 6px and checkboxes 4.5px. `--k-title-size` and `--k-title-weight` set the page title, 18px at 560 by default and 22px at 500 for a serif. `--k-weight-text` is the weight of controls and nav, 400 by default. `--k-weight-strong` is the strong weight, 480 by default. `--k-canvas-chroma` is the chroma of the page behind the main pane alone, and the light page also gets darker by 1.1 per unit of it, so a tint reads as one. `--k-accent-chroma` is the chroma of the accent, 0.19 by default, so a muted brand colour can be reached. The dark accent keeps its 0.15 to 0.19 proportion. Each default leaves every token as it was, and a test proves it. | A rounder, warmer product had to override tokens and restyle parts to get its look. Mono differs by product, so it needs a face. A warm page needs more tint than its neutrals, and a text face can read thin at 400. A tinted page at the same lightness reads as white, and a fixed accent chroma is vivid in every theme. Radius moves by role as one number, so shapes stay concentric. The title scale was fixed. |

## Prototype comparison

Four throwaway prototypes rendered one specimen page as React and as plain HTML. One harness measured all four.

| Measure | Own classes on Tailwind | shadcn + Basecoat | daisyUI 5 | Base UI + CSS Modules |
|---|---|---|---|---|
| React vs HTML cells that differ, of 30 | 0 | 30 | 0 | 12 |
| Worst cell, differing pixels | 0% | 7.6% | 0% | 0.07% |
| Density checks failed, of 84 | 0 | 0 | 0 | 0 |
| axe contrast failures, HTML / React | 0 / 0 | 11 / 14 | 16 / 16 | 0 / 0 |
| Other axe failures, HTML / React | 1 / 1 | 7 / 1 | 7 / 7 | 1 / 7 |
| Declarations per theme | 9 to 13 | 56 to 58 | 43 | 7 to 11 |
| CSS, gzip | 5.1 KB | 35.7 KB HTML, 12.3 KB React | 12.9 KB | 4.2 KB |
| Same CSS file in both renderings | yes | no | yes | yes |

The first and last columns are close. The last wins on structure and needs no Tailwind. Its costs are listed under known defects.

## Known defects to close in the real build

- React rendering has 6 `aria-hidden-focus` failures with a menu or dialog open.
- Renaming a class in a module renames a public `os-*` class. A committed class list must gate it.
- CSS Modules give no typed class maps without an extra tool.
- Each stateful component carries two state selectors, one for Base UI and one for native HTML.

## Component scope

| Tier | Components |
|---|---|
| 1, in two or more products | button, icon button, status, icon, input, textarea, select, checkbox, switch, field, banner, panel, table, pager, tabs, menu, dialog, sheet, tooltip, toast, skeleton, empty state, error state, kbd, separator, avatar, page head, top bar, sidebar |
| 2, patterns | data table with sort and filter, filter bar, command palette, log block, code block, diff view, markdown prose, file tree, form section, stat, timeline |
| 3, stays in the product | explorer, annotations, citation, terminal, YAML editor |

## Sequence

```mermaid
flowchart LR
  A["scaffold, Storybook and CI gates<br/>parity, axe, contrast, density"] --> B["design language<br/>direction picked from a measured comparison, then written rules"]
  B --> C["tier 1 components"]
  C --> D["pilot: review tool"]
  D --> E["tier 2 patterns"]
  E --> F["moor, artifact host"]
```

The look is defined in [design-language.md](design-language.md).

## Pilot

The first product was a review tool. It keeps its own shell, font and utility CSS, and moved two pages to the package. The pages were a table of review attempts and a table of repositories with a filter and switches.

The first round found the package was a bad guest. The second round ran after the fixes and deleted every workaround but one.

| Finding in round one | What changed in the package | Round two |
|---|---|---|
| Five token names collided with the product's own | Every token is `--os-*`. Knobs stay `--k-*`. | 11 re-declared tokens deleted |
| Layer order depended on import order | All rules sit in sub-layers of one `os` layer | One layer line in the product |
| The stylesheet restyled `body` and `::selection` | `os.css` matches package elements only. `base.css` is separate and optional. | Override deleted |
| `className` was dropped | Every root merges it. A test renders every export. | Utilities sit on the component |
| The page heading could not take focus | The heading has `tabindex="-1"` and a ref prop | Helper deleted |
| Two copies of Base UI shipped | Base UI is a peer dependency | One copy. Page chunk 10.6 kB to 3.8 kB gzip. |
| No busy, retry or custom-glyph states | `busy`, `retrying`, heading levels 1 to 4, glyph slots | Product code uses them |
| The tarball breaks an offline container build | None. The package needs a registry. | Still needed |

Decisions the pilot settled:

- A product adopts page by page. Untouched routes compared pixel for pixel against the build before the pilot, and they matched.
- A product keeps its utility CSS for layout. The package does not map its tokens into it.
- A product keeps its font through `--k-font-text` while it migrates, so old and new pages read as one product.
- A product replaces its toast provider in one step. Two toast stacks on one page overlap, so the package offers no second placement.
- The package had no pill then, so a private repository showed as muted text after its name. The package now has a Badge, a tinted chip, which can carry that mark.

A guest-mode gate now loads the package beside a hostile host stylesheet in both load orders. It fails when a package rule leaks out or a host rule leaks in.

## Open questions

- Three plain HTML overlay cases are unsolved. A toast pushed by the server has nothing to show it. A swap while a popup is open is untested. A popup near a screen edge is not shifted back into view.
