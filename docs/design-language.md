# Design language

These rules hold for every component in the package. Tokens live in [`tokens.css`](../src/styles/tokens.css). A product theme sets only the knobs listed under [Knobs](#knobs).

## Point of view

A working tool should read like a well-made instrument.

- Horizontal rules and alignment carry the structure.
- Size and weight carry rank.
- Colour appears only where it means something.
- The data table is the centre of every list page. The one selected row is the loudest thing on screen.
- Each product changes a few knobs, never a component.

## Type

| Role         | Size / line | Weight                | Tokens                                           | Use                                                    |
| ------------ | ----------- | --------------------- | ------------------------------------------------ | ------------------------------------------------------ |
| Page title   | 28 / 32     | 600, tracking -0.02em | `--text-title`, `--lh-title`, `--tracking-title` | One per page. Shares a baseline with its subtitle.     |
| Section head | 16 / 22     | 600                   | `--text-section`, `--lh-section`                 | Pane and dialog titles, product name in the title bar. |
| Body         | 13 / 18     | 400                   | `--text-body`, `--lh-body`                       | Everything else.                                       |
| Strong       | 13 / 18     | 500                   | `--weight-strong`                                | Buttons, current nav item, current tab.                |
| Small        | 12 / 16     | 400                   | `--text-small`, `--lh-small`                     | Help, errors, pager label, column heads at 600.        |
| Mono         | 12          | 400                   | `--font-mono`                                    | Ids, hashes, log lines.                                |

- Faces are IBM Plex Sans and IBM Plex Mono.
- The package ships them in an optional fonts stylesheet. The main stylesheet ships no font files.
- A product theme may swap the text and brand faces. The moor fixture uses Figtree and Bricolage Grotesque.
- Title size is one value for every product. Rank must look the same wherever a person works.
- All numerals are tabular. Durations and counts align right.
- Mono marks text a machine produced. Never use it for labels or prose.
- Names and values stay in text colour. Only ids, times, subtitles and help text are muted.

## Colour

| Token                                                               | Role                                                                 |
| ------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `--bg`                                                              | Window. Light sits one depth step below panes. Dark sits above them. |
| `--raised`                                                          | Data well.                                                           |
| `--float`                                                           | Menu, dialog, toast and push buttons.                                |
| `--hover`, `--pressed`                                              | Neutral steps for interaction. `--current` is `--pressed`.           |
| `--text`                                                            | Default text, at least 4.5:1 on every surface.                       |
| `--muted`                                                           | Secondary text, at least 4.5:1.                                      |
| `--disabled`                                                        | Disabled labels only.                                                |
| `--line`                                                            | Hairline separators. Also the fill of a disabled control that is on. |
| `--line-strong`                                                     | Region rules and control boundaries, at least 3:1.                   |
| `--rule`                                                            | The heavy rule under column heads, `--rule-heavy` thick.             |
| `--accent`, `--accent-fill`, `--on-accent`                          | Link and focus text form, the raw fill, and text on that fill.       |
| `--selected`, `--selected-hover`, `--selected-pressed`              | Selected data, and its hover and pressed steps.                      |
| `--on-selected`                                                     | Everything on a selected fill.                                       |
| `--primary`, `--primary-hover`, `--primary-pressed`, `--on-primary` | The one filled action per layer.                                     |
| `--chrome`, `--chrome-hover`, `--chrome-current`                    | Title bar and sidebar fill, hovered link, current link.              |
| `--on-chrome`, `--chrome-line`                                      | Text on the chrome, and the edge where it meets the content.         |
| `--ok`, `--warn`, `--bad`, `--info`                                 | Status glyphs. `--bad` is also error text.                           |
| `--warn-surface`                                                    | The warn band.                                                       |
| `--band-line`                                                       | Band hairline. Visible only when a light window is flat (depth 0).   |
| `--bad-fill`, `--on-bad`                                            | The filled danger button inside a confirming dialog.                 |

Accent may appear on selected data, the one primary action, links and focus. It never appears on hover, on current view state, on surfaces, on borders at rest or on text that is not a link.

Status colours appear only on status glyphs, error text and the warn band. Each reaches 3:1 as a glyph. Dark lifts their lightness and keeps their hue.

A step on a fill moves away from the text on it. `--primary-hover` and `--primary-pressed` mix the fill toward black under light text and toward white under dark text. `--selected-hover` and `--selected-pressed` follow the same rule at the same 12% and 24%.

A neutral step moves toward the text on it. On the chrome each step is a contrast ratio of 1.15 from the one before it. Hover and current then read the same on every bar. Hover is one step, current is two. The contrast gate holds each neighbouring pair at 1.12 or more.

## Shape

| Role                                            | Radius            | Token              |
| ----------------------------------------------- | ----------------- | ------------------ |
| Panes, tables, bands, rows                      | 0                 | `--radius-pane`    |
| Controls (button, input, select, tab, nav link) | the theme corner  | `--radius-control` |
| Marks (checkbox, menu item)                     | control minus 1px | `--radius-mark`    |
| Floating surfaces                               | control plus 2px  | `--radius-float`   |
| Avatar                                          | round             | `--radius-full`    |

## Edges and elevation

| Surface                           | Edge                                                                 |
| --------------------------------- | -------------------------------------------------------------------- |
| Region (section, well)            | One 1px `--line-strong` rule on top. No side or bottom line.         |
| Well                              | Also one tone step from the window.                                  |
| Table column heads                | 2px `--rule` under them. The heaviest line on any page.              |
| Rows, pane heads and feet, fields | 1px hairline between them.                                           |
| Controls                          | 1px boundary in `--line-strong`.                                     |
| Bands                             | Tone only. Warn takes `--warn-surface`, the others `--raised`.       |
| Bands in a flat theme             | 1px `--band-line` above and below, where the tone step vanished.     |
| Title bar, sidebar                | 1px `--chrome-line` on the side that meets the content.              |
| Menu, dialog, toast               | `--shadow-float`, which carries its own 1px contact ring. No border. |

Lines are horizontal and ranked by weight. The sidebar edge is the one vertical line. Panes never draw a box. A surface gets a line or a shadow, never both.

## States

| State                                       | Rule                                                                           |
| ------------------------------------------- | ------------------------------------------------------------------------------ |
| Hover                                       | Neutral fill one step toward the text. Never colour.                           |
| Hover on selected                           | `--selected-hover`, one step away from the on-selected text.                   |
| Pressed                                     | Neutral fill two steps toward the text. On selected, `--selected-pressed`.     |
| Selected (row, menu highlight, checked box) | One solid accent fill. Everything on it takes the on-selected colour. No ring. |
| Current (nav, tab)                          | One neutral fill and weight 500.                                               |
| Focus                                       | 2px ring in `--focus`, the accent text colour, 1px offset. No fill change.     |
| Disabled                                    | Disabled text, hairline boundary, no fill.                                     |
| Disabled and on (checked box, switch)       | Mark in disabled colour on a `--line` fill, so on and off still differ.        |
| Link                                        | Underline at rest. Hover and press thicken it to 2px. Never a fill.            |
| Invalid                                     | Boundary in `--bad`, error text in small below the control.                    |

## Status glyphs

Each status is a drawn 14px shape that reads without colour.

| Status    | Shape                       | Colour    |
| --------- | --------------------------- | --------- |
| Passed    | Disc                        | `--ok`    |
| Failed    | Diamond                     | `--bad`   |
| Running   | Half-filled ring that turns | `--info`  |
| Waiting   | Hourglass                   | `--warn`  |
| Queued    | Empty ring                  | `--info`  |
| Cancelled | Bar                         | `--muted` |

Glyphs are filled shapes, not icons from a set. The label beside them stays in text colour.

Running and Queued share `--info`. Neither is a result yet, and shape and the turn tell them apart.

## Density

| Item                | Size                                | Token            |
| ------------------- | ----------------------------------- | ---------------- |
| Control height      | 28                                  | `--h-control`    |
| Small control       | 26                                  | `--h-control-sm` |
| Table row           | 32                                  | `--h-row`        |
| Column head row     | 32                                  | `--h-head`       |
| Pane head and foot  | 36                                  | `--h-pane-head`  |
| Title bar           | 40                                  | `--h-title-bar`  |
| Sidebar width       | 224                                 | `--w-sidebar`    |
| Cell padding        | 0 12                                |                  |
| Button padding      | 0 12, 9 before a glyph, 8 for quiet |                  |
| Button gap to glyph | 6                                   |                  |
| Dialog padding      | 16                                  |                  |
| Toolbar gap         | 2                                   |                  |
| Filter bar gap      | 8                                   |                  |
| Page stack gap      | 12                                  |                  |
| Column gap          | 32                                  |                  |
| Form label column   | 88, gap 12, rows 10 apart           |                  |
| Icon and glyph      | 14                                  | `--glyph`        |
| Content width       | 1120 max                            |                  |

The density gate checks these sizes in every rendering a component has. Each component lists its rows in its own `<Name>.gates.ts`, typed by [`gates/density.ts`](../gates/density.ts).

## Knobs

A product theme sets only these. No theme sets a semantic token. A theme holds 15 declarations at most.

| Knob                                               | Changes                             | Default                  | Range                                        |
| -------------------------------------------------- | ----------------------------------- | ------------------------ | -------------------------------------------- |
| `--k-accent`                                       | Selection, primary, link, focus     | blue, L 0.545            | Any hue. Text forms are clamped to contrast. |
| `--k-hue`                                          | Temperature of all neutrals         | 262                      | 0-360                                        |
| `--k-chroma`                                       | How far neutrals lean into that hue | 0.01                     | 0-0.02                                       |
| `--k-paper`                                        | Light pane surface                  | near white               | L 0.97-1                                     |
| `--k-chrome`                                       | Title bar fill                      | paper                    | Any. Text on it is derived.                  |
| `--k-radius`                                       | Control corner                      | 3px                      | 2-4px                                        |
| `--k-depth`                                        | Window below panes, light           | 0.03                     | 0-0.05                                       |
| `--k-font-text`, `--k-font-brand`, `--k-font-mono` | Faces                               | Plex, then system stacks | One sans, one display, one mono              |
| `--k-primary`, `--k-on-primary`                    | Primary fill                        | accent                   | Accent or ink                                |
| `--k-ok`, `--k-warn`, `--k-bad`, `--k-info`        | Status hues                         | green, amber, red, blue  | 3:1 on paper                                 |

Two products whose accents are near each other must differ in at least two of chrome, depth and radius. The authgear and review fixtures share a blue. authgear therefore takes a pale chrome, a flat sheet (depth 0) and 4px corners.

## Composition

| Rule                         | Detail                                                                                                                              |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| One filled primary per layer | A page and each dialog get one filled button. It goes to the action the layer exists for.                                           |
| Embedded forms               | A form inside a page about something else submits with a default push button. When the form is the page, its submit is the primary. |
| Destructive                  | Danger text in toolbars. A filled danger button appears only inside a confirming dialog, as that layer's primary.                   |
| Toolbar order                | Quiet, default, disabled, danger, primary. The primary sits last, at the right edge.                                                |
| Toolbar buttons              | Flat glyph and label, no box at rest. Outside toolbars a default button is a push button shaped like an input.                      |
| Page head                    | Title and subtitle on one line, actions to the right on the same line.                                                              |
| Form layout                  | Label column of 88px, control and messages in the second column. Actions start under the controls.                                  |
| List page hero               | The table well, full width, directly under the filters and any band. Detail panes sit below in a 2:1 split.                         |

## Never

- A box around a pane or a table.
- A border and a shadow on one surface.
- Accent on hover, on current state or on a surface.
- Tint plus ring, or a left rail, for selection.
- Muted text for names and values.
- A second filled button in one layer.
- A display serif, a gradient or a pill-shaped status badge.
- A per-product title size.
