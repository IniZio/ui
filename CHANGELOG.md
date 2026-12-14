# Changelog

All notable changes to `@iniz/ui` are listed here, newest first. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the package uses [Semantic Versioning](https://semver.org/). Before 1.0.0 a minor or patch release may break; every break is listed with what to do.

A public name is a class, token or knob in [`public-api.lock`](public-api.lock). `test/changelog.test.mjs` fails when a name of the last release leaves the lock without a line under **Removed** in **Unreleased**.

## [Unreleased]

### Added

- `@iniz/ui/tokens.css`, `dist/tokens.css`: every `--os-*` token for light and dark and the `--k-*` knobs, in `:root` rules only, for a page that cannot load os.css, such as a sandboxed iframe.
- `Stage` and `StageSheet`: a stage for viewer content, filled with the new `--os-stage` step under the well, holding raised sheets. `measure="page"` centres a 760px document page 32px under the top, padded 40. `measure="fill"` frames the sheets 8px in, side by side, each stretching its one child such as an iframe. Below 640px wide the sheets meet the edges with no corner or shadow.
- Tokens `--os-stage`, `--os-shadow-pane-start` and `--os-shadow-pane-end`. The pane shadows cast sideways from a side pane onto a stage: a pane at the start casts toward the end.
- `TopBar` with `variant="pane"` takes `edge="always"`: opaque pane paper and a ring hairline at every scroll position, for a header over a stage. The default, `edge="scroll"`, is unchanged.
- `Textarea` takes `bare`: no fill, ring or resize grip until focus, for an editor that fills a sheet. The focus ring and an invalid ring still show.
- `AppShell` takes `fill`. The main region then neither scrolls nor keeps `scrollbar-gutter: stable`, and its one child stretches to the pane, as an iframe viewer does. It sets `data-fill` on the frame.
- `Dialog` takes `initialFocus`, a ref to the element that takes focus when the dialog opens, such as the first field.
- `ErrorState` takes `action`, a node shown in the action row after the retry button, or alone when there is no `onRetry`.
- `Button` and `IconButton` render an `<a>` when given `href`, with `download`, `target`, `rel` and the other link attributes. The look, focus ring and knobs are the button's. A link that is `disabled` or `aria-disabled` drops its `href`, keeps `aria-disabled` and `role="link"`, and ignores presses.
- Glyphs `panel-right`, `git-pull-request-closed`, `code`, `map-pin`, `eye-off`, `layers`, `unlink`, `file-x` and `message-square-plus`, from Lucide.
- `Textarea` takes `autoGrow` to grow with its text, and `maxRows` (1 to 12, default 8) to cap it. Past the cap it scrolls.
- `Text` takes `wrap="anywhere"` to break a long unbroken value, such as a hash or a path, inside its box. `truncate` still wins.
- `Meter` takes `fill` to stretch the bar to the width of its parent, with any value text at the end.
- `SplitView` takes `fill`: the main region drops its 720px column and its padding, its one child (an iframe or a canvas) stretches to the region, the view takes its parent's height and the side pane scrolls on its own. It sets `data-fill` on the root.
- `SplitView` takes `resizable`, with `sideWidth` or `defaultSideWidth` (`null` is the layout's own 260px or 240px), `onSideWidthChange`, `minSideWidth` (200), `maxSideWidth` (480) and `resizeLabel`. The hairline becomes a handle (`os-split-view-handle`) and a set width arrives as `--os-split-view-side` on the root, which also carries the layout's own width. A filled view's side pane pads 16px at the top too.
- `SeparatorHandle` (`os-separator-handle`): a focusable `role="separator"` grip around a line, with `aria-valuenow`, `aria-valuemin` and `aria-valuemax`, that resizes the pane beside it. It is dragged with pointer capture, the arrow keys move it by `step` (16px), Home and End go to `min` and `max`, and a double-click calls `onReset`. 8px wide at every pointer, with a 44px tap square around its centre under a coarse pointer, and the token focus ring. Its line lifts to the strong line colour under a pointer and to the ring colour while pressed.
- `Sheet` takes `side="bottom"`, a bottom sheet as on a phone: full width on the bottom edge with the dialog corner on top, a 36 by 4 grabber, a height that fits its body up to 48px short of the top, and a foot or body that clears the bottom safe area. It rises 16px as it fades in, and only fades under reduced motion. From 1024px wide it is a centred 640px card, and its grabber shows under a touch screen only. `size` is for the end side only. In plain HTML, set `data-side="bottom"` on the `os-sheet-popup` dialog.
- `Sheet` takes `fill` for a viewer: the body has no padding, and its one child, even an iframe, stretches to it and scrolls itself. A filled bottom sheet takes its full height. The viewer has no border. In plain HTML, set `data-fill` on the dialog.
- `MenuRadioItem` takes `note`, a muted note after the label such as "Latest". It is apart from `value`, which the group reports, and it is part of the item's name.
- A `Sidebar` link takes `links`, the links under it, such as a project's folders, to any depth. A chevron button at the start of the row (`os-sidebar-disclosure`, `aria-expanded`), where a group heading's chevron is, shows and hides them without following the link, as the WAI disclosure pattern does. `os.js` folds it in plain HTML. The rows beside a branch keep its chevron's column, so glyphs line up and a count ends on one edge. `expanded` with `onExpandedChange` holds the state; `defaultExpanded` defaults to open when a link under it is current; `toggleLabel` names the chevron. Each level (`os-sidebar-nest`) steps its content in so a child's glyph sits under its parent's label, to six levels. The row stays the full width, so a hover or current fill is as wide at each level. The rail shows the top level only.
- `Tooltip` takes `side="end"` to open beside the control, to its right in a left-to-right page, instead of above it. In plain HTML, `data-place="end"` on the popover does the same. The Sidebar rail uses it so its tooltip covers no glyph.
- `ListItem` takes `current` (`true`, `"page"`, `"step"` or `"location"`), which renders `aria-current` on the row. A row with `aria-current` or `aria-selected="true"` takes the soft selection fill, `--os-selected`, stepping to `--os-selected-hover` and `--os-selected-pressed` on a link or button row.
- `ContextMenu` opens the Menu items at the pointer over its `target`, such as a row or a tile: on a right-click or long press, and on Shift+F10 or the ContextMenu key while the target has focus. Focus returns to the target on close. On a phone it is the menu's bottom sheet.
- `SelectionBar` takes a filter row's place while items are selected: a clear button (`onClear`, `clearLabel`), the count with `countLabel` in a polite live region, and the bulk actions as children at the far end, in toolbar order with danger last. It is a toolbar at the filter row's height and hairline; arrow keys, Home and End move between the clear button and the enabled actions. Classes `os-selection-bar`, `os-selection-bar-count`, `os-selection-bar-actions`.

### Changed

- `ListItem` puts `data-*` attributes (but `data-state`) and event handlers on the item, the `listitem` that also holds the row's actions, so a hook or a handler such as `onContextMenu` covers the whole row. They went to the inner row before. Other attributes still go to the row.
- `Table` takes `selection` (`rows`, `selected`, `onSelectedChange`), and `TableRow` takes `value`. A click selects one row, Cmd or Ctrl adds or drops one, Shift selects a range. The rows are one tab stop: the arrow keys, Home and End move along them and the selection follows, Shift extends it, Cmd or Ctrl moves focus alone, Space toggles a row and Cmd or Ctrl A selects every row. `TableSelectAll` is the head checkbox, with a dash while only some rows are selected, and `TableSelectCell` is a row's checkbox.
- `Tile` and `TileGrid` (`os-tile`, `os-tile-grid`) for a grid view. A tile frames its `thumbnail` at 16 by 10 with the framed shadow, at a 4px corner inside its 12px one, and a lone glyph sits in the middle of the frame at 32px. Under it a `glyph`, a one-line `name` over a muted `meta` line, and `actions` start at the frame's edge, with the glyph and actions on the name's line. With no `thumbnail` the frame holds the `glyph`. It fills on hover and press, and `selected` draws the selected fill alone. A grid fits as many 200px columns as its width holds, 160px when `density="compact"`, 12px apart.

### Changed

- The `Table` row menu column (`kind="actions"`) is as wide as its small button and 4px after it, 28px (40px under a coarse pointer), down from 48px (56px), so a row has no blank column at its end while the menu hides.
- Every pull request and every `main` commit is published to pkg.pr.new, and a product installs it by URL such as `https://pkg.pr.new/IniZio/ui/@iniz/ui@<sha>`. Nothing is tagged or released for them. Releases of `v*` tags are unchanged.

### Fixed

- A `Table` select checkbox, in the head and in each row, sits on the row's text line. It sat 2px high, on `main` too, from the baseline of the cell's line box. Under a coarse pointer a list row's checkbox sits on the title line, not 11px under it.
- Under a mouse, a selected or hovered `Table` row's fill has the row's 6px rounded ends. They were square. Under a coarse pointer the ends stay square, so a tap area can reach past the row.
- Titles set their own colour, so a host rule on `h1` to `h6` cannot recolour them: `PageHead`, `Dialog`, `Sheet`, `Popover`, `EmptyState` and `ErrorState` titles read `--os-text`, and a `Text` heading (`as="h2"` to `"h4"`) keeps the colour it inherits. The guest-mode gate host now colours every heading.
- A key cap inside a `Button` is 12px, as the language says, not 11px.
- The `status-info` glyph is an i in a disc, as the design language says. It was a dashed ring.
- `Field` lays out a 96px label column and a 12px gap, as the design language says. It was 150px and 16px.
- `Field` stacks the label over the control when its own container is under 360px wide, not only inside a dialog. It takes the full width its parent offers.
- `Button` with `collapse` centres its glyph on a phone. The hidden label still took a 6px gap, so the glyph sat 3px left.
- `TopBar` spaces the start and the nav 4px apart, on the 4px scale, not 2px. On a phone a button that folds to its glyph centres it, 3px right of where it was.
- `Tabs` sit 4px apart, not 2px. Segmented tabs touch inside their well.
- `Composer` spaces the start and end tools 4px apart, not 2px.
- `List` puts a stacked row's avatar and an inbox row's avatar and unread dot on the title line. They sat 3 to 16px lower, centred on the title and the summary.
- `Menu` puts the check, glyph and value of an item with a description on the label line, not between the two lines.
- `Table` gives a title cell's column the width the other columns leave. It took 41px in a compact table and drew no title. Status, priority, checkbox and avatar marks centre on the row, 2px lower than before, and on a phone the lead mark, the checkbox and the trailing avatar sit on the title's first line.
- `Toast` keeps its glyph, action and close on the first line of a message that wraps.
- `SaveBar` keeps its glyph on the first line of a message that wraps.
- `Sidebar` keeps a pinned link's status dot on the first line of a name that wraps, and the link grows to hold it.

## [0.1.4] - 2026-12-13

### Added

- `Menu` takes `className` and puts it on the popup after its own class, to place it, such as a max width. `MenuGroup` and `MenuRadioGroup` take `className` for the group element.
- `MenuGroup` and `MenuRadioGroup` take a node as `label`, such as a span with a `title`. The label's text stays the group's accessible name.

### Fixed

- `useMedia` returns false where `matchMedia` is absent, as on the server. A Menu with an `IconButton` trigger threw "matchMedia is not a function" in a jsdom test that stubs it.

## [0.1.3] - 2026-12-13

### Added

- `os-scope`, a class with no rules of its own. An ejected copy carries it to keep the package focus ring and box sizing.
- `iniz-ui --cwd <dir>` runs the command for another package of a monorepo.

### Fixed

- `iniz-ui upgrade` refuses when the installed package is older than the stamp. It used to merge the downgrade.
- `iniz-ui.json` records a version and a URL, never a local path. A base that cannot be found names every place tried and `--base`.
- `iniz-ui` finds its manifest from any folder below it, and says where it looked when there is none.
- `iniz-ui eject` formats the copy with the product's Prettier, and `upgrade` merges through the same formatter, so a reformat alone never conflicts. Conflicts show the base.

- `os-hit` no longer restyles the element it is on. It used to make the element a package element, so a product link took the package link colour, underline, focus ring and type. It now adds only the tap area, and a package element inside it takes the package type again.
- Table `phone="list"`: a product link or button in any list-row cell keeps its 44px tap area. A meta cell clipped it to the line before.
- Table `phone="list"`: the lead column and the row menu column exist only when a row of the table has that part. A table with neither starts at the pane padding and its trailing cell ends 16px from the row edge, like the start.
- Table `phone="list"`: a meta line never widens the page. With a `truncate` meta cell, that cell gives way. With none, every meta cell gives way.
- Table: `truncate` on a meta cell of a list table cuts it only in the list row. It used to cut the cell in the desktop table too.
- Inbox screen: no empty band above the tabs on a phone.
- Types: `TableCell kind="id"` says an id is in the text face with tabular figures, as it renders. `PageHead` says the title is 18px, 22px in a serif face. `Text` declares `ReactElement` as its return type instead of a 300-line inferred type.

### Changed

- README: a product theme sets knobs. Where no knob exists, as for the mono face, a product may override the public `--os-*` token, such as `--os-font-mono`.

## [0.1.2] - 2026-12-13

### Changed

- **Breaking.** The package is renamed to `@iniz/ui`, and its command to `iniz-ui`. Change the dependency and every import from the old scope, as in `import { Button } from '@iniz/ui'` and `@import '@iniz/ui/os.css'`, and run `iniz-ui` for eject, diff and upgrade. No class, token or knob changed.

## [0.1.1] - 2026-12-13

### Added

- `os-hit`, a utility class that gives a product element a 44px tap area under a coarse pointer.
- `attachSheet`, which starts the bottom-sheet behaviour for React. A scrim tap closes the sheet and does not click the page.
- SplitView: a collapsible side pane and a summary line (`os-split-view-block`, `os-split-view-summary`, `os-split-view-toggle`).
- Composer `dock`, which docks it to the bottom on a phone, and PageHead `hideOnPhone`.
- Table: sticky group headers in the phone list. Tabs fill the width on a phone and scroll sideways on their own.
- Density rows read `color`, `background` and `edge` on every theme. The axe gate runs colour rules on every theme pair.
- The `eject`, `diff` and `upgrade` commands, the four-lane extending guide, a tarball on every pull request and `main` commit, and npm publish on a release tag.

### Fixed

- Guest tokens under Vite's default CSS target. The build lowers `light-dark()`, so os.css now declares `--lightningcss-light` and `--lightningcss-dark` as well.
- A tap on the filter sheet's scrim no longer clicks the page under it.

## [0.1.0] - 2026-12-13

The first release. A product that ran a pilot build from before 0.1.0 (its lock dates from 2026-12-09) meets these breaking changes. Check your theme and CSS against this list.

### Added

- Knobs `--k-accent-hue`, `--k-font-title` and `--k-title-serif`. See [Knobs](docs/design-language.md#knobs).

### Changed

- **Breaking.** The primary button is ink by default: `--k-primary` defaults to `--os-text`. It was the accent fill. To keep a coloured primary, set `--k-primary: var(--os-accent-fill)` or a colour of your own. Text on it turns dark when the fill is light.
- **Breaking.** Table id cells (`kind="id"`) are muted text in the text face with tabular figures. They were mono. Set `font-family: var(--os-font-mono)` on the cell in your own CSS if you need mono.
- **Breaking.** The page title is 18px at 560 weight, 22px at 500 with a serif title face. It was 28px. A product layout tuned to the larger title needs a look.
- **Breaking.** Table rules: the column heads sit on a 1px hairline (`--os-line`), not a 2px rule. Rows on desktop and tablet have no line between them; they sit on a 36px pitch with a hover fill. A phone list row keeps a hairline (`--os-line-row`).

### Removed

Knobs. A theme that still sets one has no effect from it.

- `--k-accent`: set `--k-accent-hue` to a hue angle (0 to 360) instead of a colour.
- `--k-chrome`, `--k-depth`, `--k-paper`, `--k-radius`: no replacement. Surfaces, depth and corners are fixed rules now. Delete the line.
- `--k-font-mono`: no replacement. Mono is Geist Mono. Override `--os-font-mono` if a product must keep its own.
- `--k-font-brand`: no replacement. The brand uses the section-head type. Delete the line.
- `--k-on-primary`: no replacement. Text on the primary fill picks dark or light from the fill. Delete the line.
- `--k-ok`, `--k-bad`, `--k-warn`, `--k-info`: no replacement. The status hues are fixed. Read `--os-ok`, `--os-bad`, `--os-warn` and `--os-info`.

Tokens. CSS that reads one gets nothing.

- `--os-rule`, `--os-rule-heavy`, `--os-chrome-line`, `--os-band-line`: use `--os-line`, or `--os-line-row` between list rows.
- `--os-primary-edge`, `--os-primary-pressed`, `--os-primary-away`: no replacement. Use Button with `variant="primary"`, which draws its own edge and states.
- `--os-bad-fill-hover`, `--os-bad-fill-pressed`: no replacement. The solid danger button draws its own states.
- `--os-current`: use `--os-nav-current` for the current sidebar item, or `--os-selected` for a selected row.
- `--os-dur-fast`: use `--os-dur-state` (150ms).
- `--os-radius-float`: use `--os-radius-sheet` (8px).
- `--os-font-brand`: no replacement; see `--k-font-brand`.

[Unreleased]: https://github.com/IniZio/ui/compare/v0.1.3...HEAD
[0.1.3]: https://github.com/IniZio/ui/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/IniZio/ui/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/IniZio/ui/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/IniZio/ui/releases/tag/v0.1.0
