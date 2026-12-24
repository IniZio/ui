# Development

## Commands

| Command                  | What it does                                                                                                |
| ------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `make setup`             | Installs from the lockfile with pnpm.                                                                       |
| `make build`             | Writes `dist/`: the stylesheets, fonts, icon sprite, types and JavaScript.                                  |
| `make storybook`         | Builds, then starts Storybook on port 6006.                                                                 |
| `make storybook-build`   | Builds, then writes `storybook-static/`.                                                                    |
| `make lint`              | Runs `tsc --noEmit`, eslint, stylelint, the token reference check and the name audit.                       |
| `make format`            | Formats with prettier.                                                                                      |
| `make check-format`      | Fails when a file needs formatting.                                                                         |
| `make test`              | Builds the package and Storybook, then tests the built package through its exports map.                     |
| `make test-engines`      | Runs the motion tests in Firefox and WebKit.                                                                |
| `make check-public-api`  | Fails when a public class or token differs from `public-api.lock`, or a rule can match outside the package. |
| `make update-public-api` | Writes `public-api.lock` again after an intended change.                                                    |
| `make check-themes`      | Checks the test themes.                                                                                     |
| `make check-glyphs`      | Checks every icon against the glyph rule.                                                                   |
| `make gates`             | Runs the Playwright gates. `GATES_PORT` sets the server port.                                               |
| `make list-checks`       | Lists every check the gates plan, one per line.                                                             |
| `make gate-map`          | Writes a site that shows what each gate looked at in the last run.                                          |
| `make screens`           | Writes a PNG of each screen in every theme and scheme to `.local-shots/screens`.                            |
| `make audit`             | Runs `pnpm audit` and fails on a high severity.                                                             |
| `make ci`                | Runs setup and every check above except `audit` and `test-engines`.                                         |

[Adding a component](adding-a-component.md#gates) explains the gates and how to run them for one component.

## From source to package

[`tokens.css`](../src/styles/tokens.css) derives the `--os-*` tokens from the `--k-*` knobs. Components read the tokens and never a knob.

Each component has one CSS Module. The build gives its classes fixed names with no hash, because plain HTML uses them. Class `root` in [`Button.module.css`](../src/components/Button/Button.module.css) becomes `os-button`, and any other class `x` becomes `os-button-x`. A variant is a prop that renders a data attribute, such as `data-variant`.

Only base.css fills the `os.base` layer.

[`fixtures/themes`](../fixtures/themes) holds five test themes. They are not in the package.

## What lint rejects

- A colour literal or a `--k-*` read in component CSS.
- A custom property in `src` that is neither `--os-*` nor `--k-*`.
- An `--os-*` name that no stylesheet declares. [`check-token-refs.mjs`](../scripts/check-token-refs.mjs) finds these, in the docs too.

After merging CSS written before the prefix existed, run `node scripts/prefix-tokens.mjs`. It renames bare token names to `--os-*` and the old layer names to `os.*`, and is safe to run again.
