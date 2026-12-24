# Extending the package

A product changes a component in minutes and keeps an upgrade path. It never waits for a pull request to merge or a release to ship. There are four lanes. Pick one by what the product needs.

| Lane                 | The product needs                                     | It does                                                 | It costs                                      |
| -------------------- | ----------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------- |
| 1. Theme or override | a different colour, face, size or spacing             | sets knobs, passes `className`, writes product CSS      | nothing beyond the package                    |
| 2. Compose           | a component the package lacks                         | builds it from package parts and `--os-*` tokens        | the product owns and tests it                 |
| 3. Eject             | a package component that behaves or looks differently | copies its source with a stamp, changes the copy        | the copy drifts until the product runs `diff` |
| 4. Upstream          | the change for every product                          | opens a pull request, installs its build by URL at once | review time, and none of the drift            |

## Which lane

```mermaid
flowchart TD
  Q1{"Does a knob, className or a product rule do it?"} -->|yes| L1["1. Theme or override"]
  Q1 -->|no| Q2{"Does the package have this component?"}
  Q2 -->|no| L2["2. Compose from parts and tokens"]
  Q2 -->|yes| Q3{"Would other products want the change?"}
  Q3 -->|yes| L4["4. Upstream: pull request, install its build now"]
  Q3 -->|no| L3["3. Eject the component"]
  L2 -.->|a second product builds it too| L4
  L3 -.->|the change is wanted upstream| L4
```

Start at lane 1 and move down only when the lane above cannot do it. Each lane down costs more to keep.

## Lane 1. Theme or override

The product sets knobs in its theme file, passes `className` to a component, or writes CSS that matches `os-*` classes and data attributes. Every package rule sits in the `os` cascade layer, so an unlayered product rule wins without `!important`. See [Layer order](using.md#layer-order).

It costs nothing to keep. A class or token the product reads is in [`public-api.lock`](../public-api.lock), so a release that removes it is a breaking change.

## Lane 2. Compose

The product builds its own component from package components, the helpers the package exports and `--os-*` tokens. It looks native because it reads the same tokens and recipes as the package.

What the package exports for this is listed in [Parts for composing](#parts-for-composing).

It costs what any product component costs. The package gates do not check it. Move it upstream when a second product builds the same thing.

## Lane 3. Eject

The product copies one component's source into its own tree, then changes the copy. A manifest records the package version each copy came from. A second command shows what changed upstream since then, and a third merges it.

```sh
pnpm exec iniz-ui eject Button --to src/ui
pnpm exec iniz-ui list
pnpm exec iniz-ui diff Button
pnpm exec iniz-ui upgrade Button
```

The rest of the product keeps using the package's own component. An ejected Button changes only the places that import the copy.

### What the copy does not get

Read this before you eject.

- The package's gates. Parity, contrast, density, keyboard, hit-area and accessibility checks run on the package's component, not on the copy.
- Fixes that land upstream after the stamp. The copy gets them only when the product runs `upgrade`.
- Stories and gate rows. They run in the package's Storybook, which the product does not have.
- A product rule that wins over the copy. The copy's rules stay in the `os.components` layer, as the package's do, so an unlayered product rule beats them.

The copy does keep the package element defaults. These are border-box, the focus ring and the package type on the outermost element. See [What it copies](#what-it-copies).

### What it copies

For React, eject copies `<Name>.tsx`, `<Name>.module.css` and any file of the component's own folder that they import. Most components are two files. `DataTable` is more than thirty. The product's bundler scopes the module's class names, so they never collide with `os-*`. An import that pointed inside the package now points at `@iniz/ui`. The copy imports other package components from the package, not from other copies.

The package element defaults in [`scope.css`](../src/styles/scope.css) match elements with an `os-*` class, and a scoped name is not one. So eject starts the copied module with one rule per class, `composes: os-scope from global`. Every element of the copy then also carries `os-scope`, a public class with no rules of its own. Without it, the copy takes box-sizing and the focus ring from whatever the product's CSS sets. Vite, webpack's css-loader and Lightning CSS all support `composes` from global. Keep those rules when you edit the copy.

When the product has Prettier, eject formats the copy with it and the product's config. The first commit of the copy then has no formatting noise.

With `--html`, eject copies what a plain HTML page runs. That is `<Name>.css`, the fixture as `<Name>.html`, and the component's behaviour script when it has one. The class names take the product's prefix. The rule is the build's rule with `os` replaced. Class `root` becomes `<prefix>-<name>` and class `x` becomes `<prefix>-<name>-x`. Set the prefix with `--prefix` on the first eject. It defaults to `app`. Classes of other package components, such as `os-icon`, stay as they are. A class attribute in the markup that names the component's root and no `os-*` class also gains `os-scope`, for the element defaults. An element that a behaviour script creates does not.

### The stamp

The manifest is iniz-ui.json. Commit it. For each ejected component it holds the package version, the rendering and the folder. It also holds a hash of each file as that version of the package wrote it. A file whose hash no longer matches carries a product change.

When the product's package.json installs the package from an `http(s)` URL, the entry also records that URL as `source`. It never records a local path. A registry install or a local tarball records the version alone, which is enough to find the release on any machine.

Every command finds the manifest the same way. It looks in the folder it runs in, then in each folder above, up to the repository root, and the first iniz-ui.json wins. So it works from any folder inside the product, and from a nested package such as an `e2e` folder. When there is none, `eject` creates it beside the nearest package.json. `list`, `diff` and `upgrade` exit with status 2 and say which folders they searched. They also name any iniz-ui.json up to four levels below. From a monorepo root, run the command in the package that ejected, or pass `--cwd`.

```sh
pnpm exec iniz-ui list --cwd packages/app
```

### Upgrading

`diff` compares the stamped version of the component with the installed one. It shows only what changed upstream, so a product edit never shows up as an upstream change.

`upgrade` runs a three-way merge per file, with the stamped version as the base. A clean merge advances the stamp. A conflict leaves markers in the file and keeps the old stamp. The markers show three sections. Yours comes first, then the stamped version after `|||||||`, then the installed version. Resolve the markers, then run `upgrade` again to advance the stamp.

When the product has Prettier, the merge first formats the stamped and the installed versions with it. A copy the product reformatted, such as with another quote style, then conflicts only where both sides really changed.

`upgrade` refuses to merge when the installed package is older than the stamp. That happens when the lockfile is behind iniz-ui.json, for example after a pull that updated the manifest but not the install. Merging then would revert the upstream changes. It names both versions, changes nothing and exits with status 2. Install the stamped version or newer, then run it again. `diff` says the same and exits with status 1, and `list` shows `older than the stamp`. Versions compare as semver, so `1.0.0-rc.2` is older than `1.0.0-rc.10`, and both are older than `1.0.0`. A pull request build and a release both carry the version in package.json, so they compare as equal. Install the release, or a pkg.pr.new build of the commit you stamped from, to get a base the stamp can name.

The stamped source comes from the installed package when the versions match. Otherwise iniz-ui tries these places in order:

1. The local cache, which `eject` and `upgrade` fill. This is how a local tarball keeps working.
2. The URL in `source`, when the manifest has one.
3. The tarball on the version's GitHub release.
4. The npm registry, for a version with no prerelease tag.

When none has it, the message names the version, each place it tried and why that place failed. Pass `--base <tarball or URL>` to name the source yourself, such as the tarball a teammate installed from. iniz-ui checks that it holds the stamped version.

### What it costs

An ejected component is the product's code. This package's gates do not prove it. Parity, contrast, density, keyboard and hit-area checks all run on the package's copy, not on yours. The copy drifts from upstream until the product runs `diff`. Run it whenever the package version changes.

### Blocking a Switch while busy

Switch has no `busy` or `readOnly` prop, and `readOnly` does not stop a checkbox from toggling. Do not copy Button's way of ignoring presses. Calling `preventDefault` in a checkbox's `onClick` puts the box back. But React still calls `onChange` with the new value, so the state and the box disagree. Keep `checked` controlled and return early from `onChange` while the action runs. React then puts the box back, and focus stays on it.

### Back to the package

Delete the copy and import the package's component again when one of these holds.

- `diff` shows that upstream now does what the copy was for.
- The change went upstream through lane 4 and shipped.
- The copy's change is small enough for a `className` or product rule.

Remove the component's entry from iniz-ui.json when you delete the copy.

## Lane 4. Upstream

Open a pull request against this repository. Every pull request, and every commit on `main`, is built and published to [pkg.pr.new](https://pkg.pr.new). The bot comments the install URL on the pull request. A product installs it at once, with no token. The URL names the commit, so a lockfile that pins one keeps working after the next push.

```sh
pnpm add https://pkg.pr.new/IniZio/ui/@iniz/ui@1a2b3c4
```

Nothing is tagged and no release is made. [Pre-release build](../.github/workflows/pkg-pr-new.yml) builds and publishes. A pull request from a fork builds with a read-only token and no secrets.

## Parts for composing

A product builds its own component from these, and an ejected copy imports them. Two worked cases are a pill-shaped filter toggle and a card with a header and actions. Both were built in a scratch product from this list alone.

| Part                                                                                                                                                                              | What it gives                                                                                                                                                                         | Kind   |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| `os-hit`                                                                                                                                                                          | Under a coarse pointer, a 44px square tap area around the element, as every package target has. It does not restyle the element.                                                      | class  |
| any `os-*` class on an element                                                                                                                                                    | The package element defaults from [`scope.css`](../src/styles/scope.css). These are border-box, the focus ring, and the package type on the outermost element.                        | rule   |
| `os-scope`                                                                                                                                                                        | The same element defaults with no component rules, for an element that is not a package element. Every element of an ejected React copy carries it.                                   | class  |
| `--os-control`, `--os-control-light`, `--os-control-light-hover`, `--os-control-light-pressed`, `--os-shadow-control`, `--os-shadow-control-hover`, `--os-shadow-control-pressed` | The raised texture of a button.                                                                                                                                                       | tokens |
| `--os-well`, `--os-shadow-well`                                                                                                                                                   | The recessed texture of a segmented well.                                                                                                                                             | tokens |
| `--os-raised`, `--os-shadow-pane`, `--os-radius-pane`                                                                                                                             | A raised pane, as for a card.                                                                                                                                                         | tokens |
| `--os-selected`, `--os-on-selected`                                                                                                                                               | The tint of a chip or row that is on.                                                                                                                                                 | tokens |
| `--os-font-text`, `--os-text-body`, `--os-lh-body`, `--os-text`                                                                                                                   | The page type, for an outer element with no `os-*` class.                                                                                                                             | tokens |
| `cx`                                                                                                                                                                              | Joins a component class with the class a caller passes.                                                                                                                               | export |
| `renderGlyph`, `isGlyphName`, `holdsName`                                                                                                                                         | A glyph slot that takes a glyph name or any node.                                                                                                                                     | export |
| `GLYPHS`, `GLYPH_NAMES`, `GRID`, `STROKE`                                                                                                                                         | The glyph drawings Icon renders.                                                                                                                                                      | export |
| `useNarrow`, `useMedia`, `NARROW`, `TABLET`, `DRAWER`                                                                                                                             | The phone, tablet and drawer widths, as the components read them.                                                                                                                     | export |
| `attachSheet`                                                                                                                                                                     | Starts the bottom-sheet behaviour for React. A scrim tap closes the sheet and does not click the page.                                                                                |
| `isNarrow`                                                                                                                                                                        | The phone width test that os.js uses.                                                                                                                                                 | export |
| `useInstant`                                                                                                                                                                      | Whether an overlay opened from the keyboard, so it shows at once.                                                                                                                     | export |
| `useDrawerOpen`                                                                                                                                                                   | Whether the AppShell drawer is open.                                                                                                                                                  | export |
| `useFrame`                                                                                                                                                                        | The selection frame a mouse drag draws over a Table or TileGrid.                                                                                                                      | export |
| `useRowDrag`                                                                                                                                                                      | The drag a Table or TileGrid starts from a selected row or tile, or from the name or picture of an unselected one, and the drop it takes.                                             | export |
| `typeOnto`, `Typed`                                                                                                                                                               | Type-ahead over the items of a selection.                                                                                                                                             |
| `sidebarKeys`                                                                                                                                                                     | Arrow keys and type-ahead over Sidebar rows.                                                                                                                                          |
| `rowDrop`                                                                                                                                                                         | The drag handlers of a Sidebar row that takes a drop: over, leave, drop and end, which a row's `li` and the document's `dragend` call.                                                | export |
| `tabbables`, `wrapTab`                                                                                                                                                            | The focus wrap that keeps Tab inside a dialog or sheet.                                                                                                                               | export |
| `moveInBar`, `focusBeside`, `isRemoveKey`                                                                                                                                         | The filter bar's arrow keys and chip removal.                                                                                                                                         | export |
| `Behaviour`, `Dataset`, `GlyphSlot`, `FrameTarget`, `DragTarget`, `RowDrag`, `RowDrop`, `SidebarDrop`                                                                             | The types of a behaviour script, a part's data attributes, a glyph slot, what a part tells the selection frame and the row drag, and what a selection carries and takes when dragged. | type   |

Keep product component CSS unlayered, or in a layer named after `os` in the product's `@layer` line. It then wins over package rules, as an override does.

A class or token in this list is in [`public-api.lock`](../public-api.lock). Removing one is a breaking change. Every export is checked by [`test/eject.test.mjs`](../test/eject.test.mjs), which ejects every component and type-checks the copies against the public entry. A component that starts to need an internal helper fails it until the helper is exported here.
