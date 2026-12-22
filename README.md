# @iniz/ui

One design system for several products. It ships tokens, one stylesheet, React components on Base UI and plain HTML renderings of the same components.

Every component follows the [design language](docs/design-language.md). A product screen is composed from the components, so product code writes business logic and layout, and no colour, font size or border.

Browse every component at <https://inizio.github.io/ui/>, or run `make storybook` locally. The docs are in [docs/](docs/). Start with the [charter](docs/charter.md).

## Install

The package is not on npm yet, so `pnpm add @iniz/ui` finds nothing. Install the tarball that every [GitHub release](https://github.com/IniZio/ui/releases) attaches. It needs no token. Replace `0.1.4` with the version you want.

```sh
pnpm add https://github.com/IniZio/ui/releases/download/v0.1.4/iniz-ui-0.1.4.tgz @base-ui/react react react-dom
```

## Quick start

React.

```tsx
import '@iniz/ui/fonts.css';
import '@iniz/ui/base.css';
import '@iniz/ui/os.css';
import { Button, PageHead } from '@iniz/ui';

export function Runs() {
  return <PageHead title="Runs" actions={<Button variant="primary">New run</Button>} />;
}
```

Plain HTML. Copy os.css and base.css from `dist/` and serve them from the product's own origin.

```html
<link rel="stylesheet" href="/static/os/base.css" />
<link rel="stylesheet" href="/static/os/os.css" />

<button class="os-button" type="button" data-variant="primary" data-size="md">New run</button>
```

## Use it

The package loads in one of two ways.

**As a guest**, beside a product's own styles. Load os.css only. It styles package elements and sets `--os-*` tokens on `:root`. It touches no other element, so the product's body font, buttons and links stay as they are. That holds inside a package element too. Take a paragraph, list, link or button that the product passes into a panel, table cell, dialog or sheet. It inherits the package font and colour. It keeps the product's margins, markers, link colour and focus ring.

```ts
import '@iniz/ui/fonts.css'; // optional: Inter, Geist Mono and Newsreader
import '@iniz/ui/os.css';
import { Button } from '@iniz/ui';
```

A product with its own cascade layers writes one line first in its entry stylesheet. It puts the package above the product's base and below its utilities. For Tailwind 4 it reads as follows.

```css
@layer theme, base, os, components, utilities;
```

Without that line the layer order follows import order. A base rule such as `button { border: 0 }` can then reach a package button.

Dark mode needs no bridge. The tokens use `light-dark()`, which follows `color-scheme`. A product that toggles a class can keep it, as in `:root.dark { color-scheme: dark; }`. The package's own switch, `data-scheme="light"` or `"dark"` on `<html>`, works too. A guest page with neither stays light. Declare the scheme in CSS or with `data-scheme`, not only with a `<meta name="color-scheme">` tag. A bundler that lowers `light-dark()`, as Vite 8 does at its default settings, sees only CSS, so a page with the tag alone stays light.

**As the whole base**, for a product built only from the package. Load base.css too. It adds a reset, the page font, colour and background, the selection colour, link styles and the focus ring for every element.

```ts
import '@iniz/ui/fonts.css';
import '@iniz/ui/base.css';
import '@iniz/ui/os.css';
```

The package owns the `--os-*` prefix. A product must not declare its own `--os-*` tokens. They would collide with the package's, or the package would overwrite them. Name the product's own properties otherwise, and set the package's look through `--k-*` knobs.

A page that needs the tokens and no component rule, such as a sandboxed iframe that cannot load os.css, loads `@iniz/ui/tokens.css`. It declares every `--os-*` token for light and dark, and holds only `:root` rules.

```html
<link rel="stylesheet" href="/static/os/tokens.css" />
```

Plain HTML products load the same files and use the `os-*` class names directly.

```html
<button class="os-button" data-variant="primary" data-size="md">Save</button>
```

Overlays also load os.js. See [docs/plain-html.md](docs/plain-html.md).

React 19 and Base UI are peer dependencies.

## Components

| Group        | Components                                                                                                                  |
| ------------ | --------------------------------------------------------------------------------------------------------------------------- |
| Navigation   | AppShell, Page, PageHead, Breadcrumb, Sidebar, TopBar, Tabs, Pager                                                          |
| Forms        | Composer, Field, Input, Textarea, Select, Checkbox, Switch, Button, IconButton                                              |
| Data Display | Panel, Table, List and ListItem, Disclosure, Stat, Text, VisuallyHidden, Status, Badge, Avatar, Meter, Kbd, Icon, Separator |
| Conversation | Conversation, ConversationCard, ConversationNotice                                                                          |
| Feedback     | Banner, EmptyState, ErrorState, Skeleton, Toast                                                                             |
| Overlays     | Dialog, Sheet, Menu, Tooltip                                                                                                |

Gaps and padding read the spacing scale, `--os-space-1` to `--os-space-8` (4, 8, 12, 16, 20, 24, 32 and 40px).

## How the pieces fit

- [`tokens.css`](src/styles/tokens.css) derives the `--os-*` semantic tokens from `--k-*` knobs. A product theme sets knobs. A product sets a knob for each choice it makes, and never overrides an `--os-*` token. Every public token is in [`public-api.lock`](public-api.lock).
- Each component has one CSS Module. The build turns class `root` in [`Button.module.css`](src/components/Button/Button.module.css) into `os-button`. Any other class `x` becomes `os-button-x`. There are no hashes.
- Variants are props that render data attributes, such as `data-variant`.
- Every rule sits in one cascade layer, `os`, split as `os.base, os.tokens, os.components`. Only base.css fills `os.base`. Unlayered product CSS wins without `!important`.
- Each component root takes its font, size, line height and colour from tokens. A host changes the font through `--k-font-text`, never by inheritance.
- Reduced motion keeps the fades and drops every movement. That covers the press scale, overlay growth, the sheet slide and the toast rise. It also stops the status spinner and skeleton shimmer. No rule outside the package's own elements changes motion.
- Tabular numerals apply in tables, meters and the pager count. Other text keeps the font's own figures.
- The main stylesheet ships no font files. An optional fonts stylesheet ships Inter, Geist Mono and Newsreader, each one variable file, latin subset, all under the SIL Open Font License. The font tokens name them first and fall back to system stacks.
- `fixtures/themes` holds five test themes. They are not part of the package.

`make lint` also runs [`check-token-refs.mjs`](scripts/check-token-refs.mjs), which fails on any `--os-*` name that no stylesheet declares. Stylelint blocks colour literals and `--k-*` reads in component CSS. Components read semantic tokens only. Stylelint and eslint reject any custom property in `src` that is neither `--os-*` nor `--k-*`. `make check-public-api` fails when a selector in the built os.css can match outside a package element or `:root`.

[`prefix-tokens.mjs`](scripts/prefix-tokens.mjs) renames bare token names to `--os-*` and old layer names to `os.*`. Run `node scripts/prefix-tokens.mjs` after merging CSS written against the old names. It is safe to rerun.

## Commands

| Command                | What it does                                                                   |
| ---------------------- | ------------------------------------------------------------------------------ |
| `make setup`           | Installs from the lockfile with pnpm.                                          |
| `make build`           | Writes `dist/os.css`, `dist/base.css`, `dist/fonts.css`, the fonts and the JS. |
| `make test`            | Builds, then tests the built package through its exports map.                  |
| `make lint`            | Runs `tsc --noEmit`, eslint, stylelint and the name audit.                     |
| `make format`          | Formats with prettier.                                                         |
| `make check-format`    | Fails when a file needs formatting.                                            |
| `make storybook`       | Starts Storybook on port 6006.                                                 |
| `make storybook-build` | Writes `storybook-static/`.                                                    |
| `make audit`           | Runs `pnpm audit`.                                                             |
| `make gates`           | Runs the Playwright gates. `GATES_PORT` sets the server port.                  |
| `make ci`              | Runs every check above, gates included.                                        |

## Storybook

Storybook is the component registry. See [docs/storybook.md](docs/storybook.md). To add a component, see [docs/adding-a-component.md](docs/adding-a-component.md). The design decisions are in [docs/charter.md](docs/charter.md). The visual rules are in [docs/design-language.md](docs/design-language.md). The interaction rules, with their sources and checks, are in [docs/interaction-details.md](docs/interaction-details.md).

## Using in a product

This section covers the React layer. Stylesheet loading is in [Use it](#use-it).

Install the package with its peer dependencies, React 19, React DOM 19 and `@base-ui/react` 1.8 or newer. Base UI is a peer so a product that already ships it does not get a second copy.

Import components by name from the package root.

```tsx
import { Button, PageHead, Table, TableRow } from '@iniz/ui';
```

The package declares no side effects beyond its stylesheets and the plain-HTML script. A bundler drops every component the product does not import. An entry that imports only `Button` bundles to about 1.2 kB gzip with no Base UI code.

### Theme knobs

A guest product sets its knobs in one block, inside `@layer os.tokens`, in a stylesheet that loads after os.css. A theme makes four choices. `--k-hue` and `--k-chroma` set the temperature of every neutral. `--k-accent-hue` colours the focus ring and links. `--k-primary` fills the primary action, ink by default. `--k-font-title` sets the page-title face, and `--k-title-serif: 1` marks it a serif. The text face is `--k-font-text`, the mono face `--k-font-mono` and the text weight `--k-weight-text` (400) and the strong weight `--k-weight-strong` (480). `--k-density: 1` makes rows, nav rows, table heads, menu items and the toolbar compact on a fine pointer, and touch sizes stay as they are. `--k-radius: 1` rounds every corner by role. Controls become 10px, cards and menus 14px, the pane and dialogs 16px and marks 6px. `--k-title-size` and `--k-title-weight` set the page title (18px at 560 by default). `--k-canvas-chroma` tints the page behind the main pane on its own, so it can lean further into the hue than the neutrals, and the light page gets darker with it. `--k-accent-chroma` sets how vivid the accent is (0.19 by default), for a muted brand colour. The block below changes the accent, the neutral hue and the text face.

```css
@layer os.tokens {
  :root {
    --k-accent-hue: 160;
    --k-hue: 160;
    --k-font-text: 'IBM Plex Sans', system-ui, sans-serif;
  }
}
```

Dark mode follows the product's own `color-scheme`, so the block needs no dark arm.

### className

Every component whose root is one element takes `className` and puts it after its own class. Use it to place the component with margin, width or a grid area. Do not use it to restyle the component. A product that wants another look sets knobs.

- Other props, such as `id`, `data-*` and `ref`, also reach the root.
- `Select`, `Checkbox` and `Switch` have a wrapper and a native control. `className` goes to the wrapper and every other prop goes to the control.
- `ListItem` has a wrapper and a row. `className` goes to the `li` and every other prop goes to the row, which is a link, a button or a `div`.
- `Menu` has no root of its own. Its `className` goes to the popup, to place it, such as a max width. `MenuGroup` and `MenuRadioGroup` put theirs on the group element. These take no other props.
- `Dialog`, `Sheet`, `Tooltip` and `ToastProvider` have no root of their own. Their prop types have no `className`, so TypeScript rejects one.

[`test/class-name.test.mjs`](test/class-name.test.mjs) renders every export with a `className` and a `data-probe` attribute. It renders the Menu cases open in a browser and checks `className` alone. It fails when a component drops either, and when an export has no entry in its table.

### Focus the page heading after navigation

`PageHead` renders its title as an h1 with `tabindex="-1"`. It takes focus from code and not from the Tab key. Pass `titleRef` to reach it.

```tsx
const title = useRef<HTMLHeadingElement>(null);
useEffect(() => title.current?.focus(), [pathname]);

<PageHead title="Runs" titleRef={title} />;
```

A plain HTML page sets `tabindex="-1"` on the h1 and calls `focus()` on it.
