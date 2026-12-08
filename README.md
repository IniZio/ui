# the team design system

One package for React products and plain HTML products. It ships one stylesheet and a typed React layer on Base UI.

This repo is a tracer bullet. It builds the package and the Storybook. Two components, Button and Dialog, prove the pipeline. They follow the [design language](docs/design-language.md).

## Use it

```ts
import '@inizio/ui/fonts.css'; // optional: IBM Plex Sans and Mono
import '@inizio/ui/os.css';
import { Button } from '@inizio/ui';
```

Plain HTML products load `os.css` and use the `os-*` class names directly.

```html
<button class="os-button" data-variant="primary" data-size="md">Save</button>
```

Overlays also load os.js. See [docs/plain-html.md](docs/plain-html.md).

The package is private and not published. React 19 is a peer dependency.

## How the pieces fit

- [`tokens.css`](src/styles/tokens.css) derives semantic tokens from `--k-*` knobs. A product theme sets knobs only.
- Each component has one CSS Module. The build turns class `root` in [`Button.module.css`](src/components/Button/Button.module.css) into `os-button`. Any other class `x` becomes `os-button-x`. There are no hashes.
- Variants are props that render data attributes, such as `data-variant`.
- Cascade layers are `reset, tokens, components`. Product CSS stays unlayered and wins without `!important`.
- The main stylesheet ships no font files. An optional fonts stylesheet ships IBM Plex Sans 400, 500 and 600 and IBM Plex Mono 400, latin subset. The font knobs name Plex first and fall back to system stacks.
- `fixtures/themes` holds five test themes. They are not part of the package.

Stylelint blocks colour literals and `--k-*` reads in component CSS. Components read semantic tokens only.

## Commands

| Command                | What it does                                                  |
| ---------------------- | ------------------------------------------------------------- |
| `make setup`           | Installs from the lockfile with pnpm.                         |
| `make build`           | Writes `dist/os.css`, `dist/fonts.css`, the fonts and the JS. |
| `make test`            | Builds, then tests the built package through its exports map. |
| `make lint`            | Runs `tsc --noEmit`, eslint and stylelint.                    |
| `make format`          | Formats with prettier.                                        |
| `make check-format`    | Fails when a file needs formatting.                           |
| `make storybook`       | Starts Storybook on port 6006.                                |
| `make storybook-build` | Writes `storybook-static/`.                                   |
| `make audit`           | Runs `pnpm audit`.                                            |
| `make gates`           | Runs the Playwright gates. `GATES_PORT` sets the server port. |
| `make ci`              | Runs every check above, gates included.                       |

## Storybook

Storybook is the component registry. See [docs/storybook.md](docs/storybook.md). To add a component, see [docs/adding-a-component.md](docs/adding-a-component.md). The design decisions are in [docs/charter.md](docs/charter.md). The visual rules are in [docs/design-language.md](docs/design-language.md).
