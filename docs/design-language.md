# Design language

These rules hold for every component in the package. Tokens live in [`tokens.css`](../src/styles/tokens.css). A product theme sets only the knobs listed under [Knobs](#knobs).

## Point of view

Soft sheets on a tinted canvas.

- The page is a quiet canvas. Content sits on white sheets with a hairline and a whisper of shadow.
- Separation inside a sheet is a hairline. Separation between sheets is space. No heavy rules.
- Shape grows with size. Small things are a little round, sheets rounder, dialogs roundest.
- Size and weight carry rank. One friendly sans does all of it.
- Colour appears only where it means something. That is the primary action, selection, links, focus and status.
- Each product changes a few knobs, never a component.

A look is judged on full product screens, not on grids of variants.

## Building a screen

Product code composes components and writes no colour, font size, border or pixel gap of its own. It reads `--os-space-*` for a gap, and `Text` for secondary text.

| Component        | Rules                                                                                                                                                                                                                                                                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AppShell         | Top bar, optional sidebar and main. The top bar and sidebar sit on the canvas with no edge. Main scrolls on its own, and the brand lines up with the sidebar items at 22px.                                                                                                                                                                 |
| Page             | One column inside main. Narrow is 640, default 960 and wide fills. Padding is 24 and children are 20 apart. The foot bar is 56 high, has a hairline above it and sticks to the bottom, so the last row is never cut.                                                                                                                        |
| Stat             | Label 13 at 500 in muted, then the figure at 28 with tabular numerals, then a muted unit. The delta puts its tone on the arrow only. The caller decides whether a rise is good. It draws no box unless `sheet` is set.                                                                                                                      |
| List             | One sheet. Rows are 40 high at least and split by hairlines. A row has a leading mark, a title at 550, a muted summary that takes the free width, and a meta slot at the end. A link or button row fills on hover and shows the focus ring inset. Comments use the stacked layout. A list placed straight in a well gives up its own sheet. |
| Composer         | One sheet at the dialog radius. The text area has no border and grows to ten lines. The sheet shows the focus ring while the text area has focus. The foot has a start slot and an end slot with the primary button. Ctrl or Cmd with Enter submits.                                                                                        |
| Text             | Tone is default, muted or faint. Size is body or small. Weight is normal or strong, which is 550. Faint is one step under muted and holds 4.5:1 on the canvas and on sheets.                                                                                                                                                                |
| Table            | A column takes a width name on its head cell: hug, xs, sm, md, lg or fill. These are 64, 96, 144 and 224px. A cell that must not wrap takes `truncate`.                                                                                                                                                                                     |
| Switch, Checkbox | A description sits under the label in small muted text. The control lines up with the first line.                                                                                                                                                                                                                                           |
| Field            | One control, or a group of controls under one legend. Both use the 96px label column.                                                                                                                                                                                                                                                       |
| Panel            | A title bar is optional. Without one the panel takes an `aria-label`.                                                                                                                                                                                                                                                                       |

## Type

| Role         | Size / line | Weight                | Tokens                                                    | Use                                    |
| ------------ | ----------- | --------------------- | --------------------------------------------------------- | -------------------------------------- |
| Page title   | 24 / 30     | 650, tracking -0.02em | `--os-text-title`, `--os-lh-title`, `--os-tracking-title` | One per page.                          |
| Big number   | 28 / 32     | 650, tabular          | `--os-text-number`, `--os-lh-number`                      | The figure on a stat card.             |
| Section head | 16 / 22     | 600                   | `--os-text-section`, `--os-lh-section`                    | Card, sheet and dialog titles, brand.  |
| Body         | 14 / 20     | 400                   | `--os-text-body`, `--os-lh-body`                          | Everything else, fields and cells too. |
| Label        | 13 / 18     | 500                   | `--os-text-label`, `--os-lh-label`                        | Buttons, field labels, segments.       |
| Small        | 12 / 16     | 400, 500 on heads     | `--os-text-small`, `--os-lh-small`                        | Help, errors, column heads, badges.    |
| Current      | body        | 550                   | `--os-weight-current`                                     | Current nav item and current tab.      |

- Faces are Figtree, a variable geometric sans, and JetBrains Mono. The package ships both, latin subset, in an optional fonts stylesheet. The main stylesheet ships no font files. One warm face reads friendly without a second display face.
- A product theme may swap the faces through `--k-font-text` and `--k-font-mono`.
- Title size is one value for every product, so rank looks the same wherever a person works.
- Numerals are tabular in numeric cells, end-aligned cells and big numbers, so figures align.
- Mono marks text a machine produced, such as ids, hashes and log lines. Never labels or prose.
- Muted text is a mid neutral at 4.5:1 or more on canvas, sheet and hover. Names and values stay in text colour.

## Colour

| Token                                                                           | Role                                                                     |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `--os-bg`                                                                       | Canvas. A very light neutral leaning to the neutral hue. Dark: L 0.17.   |
| `--os-raised`                                                                   | Sheet. Paper in light, one step lighter than canvas in dark.             |
| `--os-float`                                                                    | Menu, tooltip, toast, dialog. Paper in light, two steps up in dark.      |
| `--os-sunken`                                                                   | Faint band inside a sheet: column heads, disabled fields, neutral badge. |
| `--os-hover`, `--os-pressed`                                                    | Neutral steps for interaction. `--os-current` is `--os-hover`.           |
| `--os-text`, `--os-muted`, `--os-faint`, `--os-disabled`                        | Ink, mid neutral, a step under it, inactive.                             |
| `--os-line`                                                                     | Hairline: a sheet's edge and the line inside one.                        |
| `--os-line-field`                                                               | Field edge: input, textarea, select. 3:1 on canvas and sheet.            |
| `--os-rule`                                                                     | One step firmer than a hairline: separator rule, button and key edges.   |
| `--os-line-strong`                                                              | A 3:1 boundary that alone marks a control: checkbox, switch track.       |
| `--os-accent`, `--os-accent-fill`, `--os-on-accent`                             | Link and focus text form, the raw fill, and text on that fill.           |
| `--os-selected`, `--os-selected-hover`, `--os-selected-pressed`                 | Selection tint and its steps.                                            |
| `--os-on-selected`, `--os-selected-line`                                        | Accent text on the tint (menu, toggle), and a 3:1 accent edge and ring.  |
| `--os-primary`, `--os-primary-hover`, `--os-primary-pressed`                    | The one filled action per layer.                                         |
| `--os-chrome`, `--os-chrome-hover`, `--os-chrome-current`                       | Navigation on the canvas: rest, hovered and current item.                |
| `--os-ok`, `--os-warn`, `--os-bad`, `--os-info`                                 | Tone marks. `--os-bad` is also error text.                               |
| `--os-ok-surface`, `--os-warn-surface`, `--os-bad-surface`, `--os-info-surface` | Soft tone tints for badges and banners, each with a `-line` edge.        |
| `--os-bad-fill`, `--os-on-bad`                                                  | The solid destructive button.                                            |

- Neutrals are ink mixed into paper. A theme that changes ink, paper and canvas then keeps every step in proportion.
- Accent defaults to an indigo-violet, strong enough for white text at 4.5:1. The primary button is solid accent with white text at 600.
- A selected row is a soft accent tint behind the row and nothing else. Text stays ink, muted stays muted, status marks and meter fills keep their tone, at rest, on hover and when pressed. A highlighted menu item and a toggle that is on may take accent text. Never a solid fill across a row. A solid band shouts louder than the data in it.
- Status colour sits on the mark only. The label stays in text colour. Dark lifts the lightness of each tone and keeps its hue.
- A step on a fill moves away from the text on it, by 10% and 20%.
- Navigation steps on the canvas are fixed contrast ratios, 1.13 for hover and 1.13 squared for current. They then read the same on a warm, a cool and a dark canvas. The contrast gate holds each step at 1.12 or more.

## Shape

| Role                                                             | Radius (default) | Token                 |
| ---------------------------------------------------------------- | ---------------- | --------------------- |
| Checkbox, key cap                                                | 4                | `--os-radius-check`   |
| Small things in a control or list: menu item, tab, chip, segment | 6                | `--os-radius-mark`    |
| Controls: button, input, select, segmented track, nav item       | 8                | `--os-radius-control` |
| Sheets: card, table, menu, toast, banner                         | 12               | `--os-radius-sheet`   |
| Largest: dialog, side sheet's inner corners                      | 16               | `--os-radius-modal`   |
| Switch track and thumb, avatar, meter, dots                      | full             | `--os-radius-full`    |

All derive from `--k-radius` as half, minus 2, itself, plus 4 and plus 8. An inner corner plus its padding then meets the outer corner.

## Surfaces and elevation

| Step  | Surfaces                 | Edge and shadow                                                                            |
| ----- | ------------------------ | ------------------------------------------------------------------------------------------ |
| Sheet | Card, table, button, kbd | 1px `--os-line` (button, kbd `--os-rule`) and `--os-shadow-sheet`, 0 1px 2px at 6% ink.    |
| Field | Input, textarea, select  | 1px `--os-line-field`, 3:1 on canvas and sheet. No shadow, so the edge alone marks it.     |
| Float | Menu, tooltip, toast     | 1px `--os-line` and `--os-shadow-float`, 0 8px 24px -6px at 16% ink.                       |
| Modal | Dialog, side sheet       | `--os-shadow-modal` over `--os-scrim`, a neutral dim with no blur. The page stays legible. |

- Sidebar and top bar sit on the canvas with no line between them and the content. The current item reads by fill. The top bar spans the full width, and its brand starts at 22px, in line with the sidebar labels.
- Inside a sheet, a head carries the title with no line under it. A foot is split off by a hairline.
- A table placed straight in a card gives up its own sheet, so a sheet never sits in a sheet.
- In dark, a higher step is first a lighter surface. Shadows only deepen.

## States

| State    | Rule                                                                                     |
| -------- | ---------------------------------------------------------------------------------------- |
| Hover    | Neutral fill one step toward the text. A field or button firms its edge. Never colour.   |
| Pressed  | Neutral fill two steps. A raised button drops its shadow.                                |
| Selected | Soft accent tint behind the item. A row keeps its text colours; a toggle takes accent.   |
| Current  | Nav: `--os-chrome-current` and weight 550. Tab: ink and a 2px ink underline.             |
| Focus    | 2px `--os-focus` ring, 3:1 on every surface, 2px gap. A field: no gap, a soft halo.      |
| Checked  | Checkbox and switch take the solid accent fill.                                          |
| Disabled | Disabled text, a sunken fill and no shadow.                                              |
| Link     | Accent text, underlined. Breadcrumb ancestors are muted with no underline, ink on hover. |
| Invalid  | Edge in `--os-bad`, error text in small below the control.                               |

## Status marks

A small tone mark, then the label in text colour. Each mark reads without colour.

| Glyph            | Shape                     | Colour       |
| ---------------- | ------------------------- | ------------ |
| `status-ok`      | Check in a disc           | `--os-ok`    |
| `status-bad`     | Cross in a disc           | `--os-bad`   |
| `status-warn`    | Exclamation in a triangle | `--os-warn`  |
| `status-info`    | i in a disc               | `--os-info`  |
| `status-run`     | Turning ring              | `--os-info`  |
| `status-neutral` | Dot                       | `--os-muted` |

A badge is a chip with the mark corner, a hairline and the soft tint of its tone. The tones are neutral, accent, ok, warn, bad and info. Its text is 12px at 500 in text colour. An optional glyph carries the tone. A banner is a sheet in the same tint with its tone glyph.

## Density

Compact, not cramped. Gaps sit on a 4px scale. `--os-space-1` to `--os-space-8` are 4, 8, 12, 16, 20, 24, 32 and 40.

| Item               | Size                                                        | Token                          |
| ------------------ | ----------------------------------------------------------- | ------------------------------ |
| Control height     | 32                                                          | `--os-h-control`               |
| Small control      | 28                                                          | `--os-h-control-sm`            |
| Table and list row | 40, cell padding 0 12                                       | `--os-h-row`                   |
| Column head row    | 36                                                          | `--os-h-head`                  |
| Card head and foot | 48                                                          | `--os-h-pane-head`             |
| Top bar            | 52                                                          | `--os-h-title-bar`             |
| Sidebar width      | 232, padding 12                                             | `--os-w-sidebar`               |
| Button padding     | 0 12, sm 0 10, quiet 0 10                                   |                                |
| Sheet padding      | 16; dialog and side sheet 20                                |                                |
| Menu padding, item | 6; item 32 high, 0 10                                       |                                |
| Underline tab      | 36 high, 16 apart                                           |                                |
| Form label column  | 96, gap 12                                                  |                                |
| Icon               | 16; status mark 14; badge 12                                | `--os-glyph`                   |
| Meter track        | 6, full radius                                              | `--os-h-meter`                 |
| Page width         | narrow 640, default 960, wide fills                         | `Page`                         |
| Page padding       | 24, children 20 apart                                       | `--os-space-6`, `--os-space-5` |
| Page foot bar      | 56 high                                                     |                                |
| Stat number        | 28 / 32, label 13 / 18                                      | `--os-text-number`             |
| List row           | 40 min, padding 0 12                                        | `--os-h-row`                   |
| Composer           | Sheet radius 16, text 16 / 16 / 8 padding, foot 8 / 12 / 12 | `--os-radius-modal`            |

The density gate checks these sizes in every rendering a component has. Each component lists its rows in its own `<Name>.gates.ts`, typed by [`gates/density.ts`](../gates/density.ts).

## Motion

Hover, press and selection ease out in 140ms (`--os-dur-fast`). Overlays fade and grow from 0.98 in 160ms (`--os-dur-overlay`). Skeletons shimmer slowly. Reduced motion turns all of it off. Motion confirms a change and never delays one.

## Knobs

A product theme sets only these. No theme sets a semantic token. A theme holds 15 declarations at most.

| Knob                                        | Changes                              | Default                 | Range                        |
| ------------------------------------------- | ------------------------------------ | ----------------------- | ---------------------------- |
| `--k-accent`                                | Primary, selection, link, focus      | indigo-violet, hue 280  | Any. Text forms are clamped. |
| `--k-hue`                                   | Neutral lean and dark surfaces       | 280                     | 0-360                        |
| `--k-chroma`                                | How far neutrals lean into that hue  | 0.008                   | 0-0.02                       |
| `--k-canvas`                                | Light page under the sheets          | L 0.975, tinted by hue  | L 0.95-0.99                  |
| `--k-paper`                                 | Light sheet surface                  | white                   | L 0.98-1                     |
| `--k-ink`                                   | Light text, and every neutral step   | L 0.22, tinted by hue   | L 0.15-0.3                   |
| `--k-radius`                                | Control corner; every corner follows | 8px                     | 6-10px                       |
| `--k-font-text`, `--k-font-mono`            | Faces                                | Figtree, JetBrains Mono | One sans, one mono           |
| `--k-primary`, `--k-on-primary`             | Primary fill                         | accent                  | Accent or ink                |
| `--k-ok`, `--k-warn`, `--k-bad`, `--k-info` | Status hues                          | green, amber, red, blue | 3:1 on paper                 |

Two products whose accents are near each other must differ in canvas, radius or ink. The authgear and review fixtures share a blue. authgear takes a cool tinted canvas and 8px corners, and review takes 6px corners.

## Composition

| Rule                         | Detail                                                                                                                                  |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| One filled primary per layer | A page and each dialog get one filled button, for the action the layer exists for.                                                      |
| Destructive                  | Danger text in toolbars. The solid red button appears only inside a confirming dialog, as its primary.                                  |
| Toolbar order                | Quiet, default, disabled, danger, primary. The primary sits last, at the end edge.                                                      |
| Page head                    | Title, a subtitle on its baseline while it fits whole, else on its own line, a description under it at 72ch, actions on the title line. |
| Dialog                       | Title, muted text, then a footer row across the full width with the actions at the end.                                                 |
| Form layout                  | Label column of 96px, control and messages in the second column.                                                                        |
| List page                    | The table sheet under the page head and filters. Detail cards sit below.                                                                |

## Never

- A heavy rule, or a line between the sidebar or top bar and the content.
- A solid accent fill across a selected row.
- A sheet inside a sheet.
- Colour on hover, or a status colour on a label.
- A second filled button in one layer.
- A per-product title size.
