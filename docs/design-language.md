# Design language

These rules hold for every component in the package. Tokens live in [`tokens.css`](../src/styles/tokens.css). A product theme sets only the knobs listed under [Knobs](#knobs).

## Point of view

The look is Graphite. It is engineered, near-neutral and quiet, with one white pane inset on a near-white page.

- Edges are 1px rings of the ink at 4 to 12%, never solid borders. Hairlines mark groups, not every row.
- Depth is stacks of faint layers. None is darker than 6% at rest, and floating things carry the deeper layers tucked under them.
- Buttons are lit, with a top highlight, a bottom shade and a contact shadow. The primary is near-black.
- Size and weight carry rank. Text is 13/20 at half weights. Headings are 500 to 600 and tighten as they grow.
- One temperature for every neutral. The accent does one job, the focus ring and links. Status keeps its own colours.
- Dark is built from surface steps and white rings, not inverted.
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

| Role         | Size / line | Weight                       | Tokens                                                    | Use                                       |
| ------------ | ----------- | ---------------------------- | --------------------------------------------------------- | ----------------------------------------- |
| Page title   | 20 / 28     | 600, tracking -0.02em        | `--os-text-title`, `--os-lh-title`, `--os-tracking-title` | One per page, in the title face.          |
| Display      | 28 / 35     | 600, tracking -0.03em        | `--os-text-display`, `--os-tracking-display`              | The one greeting on a home screen.        |
| Big number   | 28 / 32     | 600, tabular                 | `--os-text-number`, `--os-lh-number`                      | The figure on a stat card.                |
| Heading      | 16 / 24     | 600, tracking -0.01em        | `--os-text-heading`, `--os-lh-heading`                    | Dialog and side sheet titles.             |
| Section head | 14 / 20     | 600, tracking -0.01em        | `--os-text-section`, `--os-lh-section`                    | Card and panel titles, brand.             |
| Body         | 13 / 20     | 400, 450 on controls and nav | `--os-text-body`, `--os-lh-body`, `--os-weight-ui`        | Everything else, fields and cells too.    |
| Label        | 13 / 20     | 500                          | `--os-text-label`, `--os-lh-label`, `--os-weight-strong`  | Buttons, field labels.                    |
| Small        | 12 / 16     | 400, 500 on heads            | `--os-text-small`, `--os-lh-small`                        | Help, errors, column heads, badges, keys. |

- Faces are Geist for text and Geist Mono for code, with Newsreader for a serif title face. The package ships all three, latin subset, in an optional fonts stylesheet. All are under the SIL Open Font License. The main stylesheet ships no font files.
- A theme sets the text face through `--k-font-text` and the page-title face through `--k-font-title`. A serif title face also sets `--k-title-serif: 1`, which makes the title 24px at 500 and the greeting 34px, as a serif reads smaller.
- Ids and numbers use the text face with tabular numerals. Mono is only for code and log lines.
- Muted text holds 4.5:1 on the page, a pane and a hover fill. Names and values stay in text colour.

## Colour

| Token                                                                             | Role                                                                            |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `--os-bg`                                                                         | Page. L 0.985 at the theme temperature. Dark: L 0.165.                          |
| `--os-raised`                                                                     | Pane and card. White in light, L 0.2 in dark.                                   |
| `--os-float`                                                                      | Menu, toast, dialog, sticky bar. White in light, L 0.235 in dark.               |
| `--os-sunken`, `--os-hover`, `--os-pressed`                                       | The ink at 3, 4 and 9% (dark 3, 6 and 12%).                                     |
| `--os-field`, `--os-control`, `--os-control-hover`, `--os-chip`, `--os-thumb`     | Field, button, key and segment fills: white in light, the ink at 3 to 12% dark. |
| `--os-text`, `--os-muted`, `--os-faint`, `--os-icon`, `--os-disabled`             | Ink, a mid neutral, a step under it, glyph grey, inactive.                      |
| `--os-ring`, `--os-line`, `--os-line-row`                                         | Edge ring at 8% (dark 10%), group hairline at 7%, row hairline at 5.5%.         |
| `--os-line-field`, `--os-line-field-hover`                                        | Field ring at 8%, 14% on hover.                                                 |
| `--os-line-strong`                                                                | A 3:1 mark that alone carries meaning: the breadcrumb chevron.                  |
| `--os-track`, `--os-meter`, `--os-meter-track`                                    | Switch track off, meter fill and meter track: the ink at 14, 55 and 8%.         |
| `--os-accent`, `--os-focus`, `--os-halo`                                          | Link text, focus ring and its soft halo, from `--k-accent-hue`.                 |
| `--os-accent-fill`, `--os-on-accent`                                              | A solid accent fill and text on it, for a theme whose primary is the accent.    |
| `--os-selected`, `--os-selected-hover`, `--os-selected-pressed`                   | The ink at 6.5, 8 and 10%, with ink text on it.                                 |
| `--os-primary`, `--os-primary-hover`, `--os-primary-light`, `--os-shadow-primary` | The one lit fill per layer, ink unless `--k-primary` says otherwise.            |
| `--os-chrome`, `--os-chrome-hover`, `--os-chrome-current`                         | The top bar on the page: rest, hovered and current item.                        |
| `--os-ok`, `--os-warn`, `--os-bad`, `--os-info`                                   | Tone marks. `--os-bad` is also error text and the invalid ring.                 |
| `--os-ok-surface`, `--os-warn-surface`, `--os-bad-surface`, `--os-info-surface`   | Tone tints at 10% (dark 16%), each with a `-line` ring.                         |
| `--os-bad-fill`, `--os-on-bad`, `--os-shadow-bad`                                 | The lit destructive button.                                                     |

- Every neutral is one hue and chroma, `--k-hue` and `--k-chroma`. Fills and rings are the ink at an alpha, so they sit right on the page, a pane and a menu alike.
- The accent colours the focus ring and links, nothing else. Checked boxes, switches, meters and avatars are ink.
- A selected row is the soft ink fill behind the row and nothing else. Text, status marks and meter fills keep their colour.
- Status colour sits on the mark only. The label stays in text colour. Dark lifts the lightness of each tone.
- Top-bar steps are fixed contrast ratios from the page, 1.13 for hover and 1.13 squared for current. The contrast gate holds each at 1.12 or more.

## Shape

| Role                                                | Radius | Token                                   |
| --------------------------------------------------- | ------ | --------------------------------------- |
| Checkbox, key, badge, menu item                     | 4      | `--os-radius-check`, `--os-radius-mark` |
| Controls: button, input, select, tab, nav item, row | 6      | `--os-radius-control`                   |
| Cards, menus, toasts, composer, list rows           | 8      | `--os-radius-sheet`                     |
| The pane                                            | 12     | `--os-radius-pane`                      |
| Dialog, side sheet's inner corners                  | 14     | `--os-radius-modal`                     |
| Switch track and thumb, avatar, meter, dots         | full   | `--os-radius-full`                      |

A menu's 4px padding plus a 4px item corner meets its 8px corner, so nested corners stay concentric.

## Surfaces and elevation

| Step    | Surfaces                   | Edge and shadow                                                                                             |
| ------- | -------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Pane    | The main region            | `--os-shadow-sheet`: the 8% ring; dark adds a 4% top highlight.                                             |
| Card    | Panel well, stat, composer | `--os-shadow-sheet`.                                                                                        |
| Control | Button                     | `--os-shadow-control`: a 10% ring and a 3% contact layer; dark an 8% ring and a top highlight.              |
| Field   | Input, textarea, select    | `--os-shadow-field`: the 8% ring. Hover 14%. Focus `--os-shadow-focus`. Invalid `--os-shadow-invalid`.      |
| Float   | Menu, toast                | `--os-shadow-float`: the ring, then 1px at 2%, 0 4px 8px -4px at 4% and 0 16px 24px -8px at 8%.             |
| Modal   | Dialog, side sheet         | `--os-shadow-modal` over `--os-scrim`: the ring, then 1px at 2%, 8px 16px -4px at 4%, 24px 32px -8px at 8%. |

- The sidebar sits on the page with no line between it and the pane.
- Inside a card, a head carries the title with no line under it. A foot is split off by a hairline.
- A table placed straight in a card gives up its own frame, so a sheet never sits in a sheet.
- In dark, a higher step is first a lighter surface, with a white ring at 10%. Shadows only sit under floating things.

## States

| State    | Rule                                                                                     |
| -------- | ---------------------------------------------------------------------------------------- |
| Hover    | The 4% ink fill (dark 6%). A field or button firms its ring. Never colour.               |
| Pressed  | The 9% ink fill on quiet controls.                                                       |
| Selected | The 6.5% ink fill behind the item, ink text.                                             |
| Current  | Nav and tab: the selected fill and ink text.                                             |
| Focus    | 2px `--os-focus` ring, 2px gap. A field: a 1px ring and a 3px halo, no gap.              |
| Checked  | Checkbox and switch take the ink fill.                                                   |
| Disabled | Disabled text; a button keeps its ring and drops its light.                              |
| Link     | Accent text, underlined. Breadcrumb ancestors are muted with no underline, ink on hover. |
| Invalid  | A 1px `--os-bad` ring, error text in small below the control.                            |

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

A product theme sets only these. No theme sets a semantic token. A theme holds 15 declarations at most. A theme is four choices on fixed rules.

| Knob              | Changes                                 | Default       |
| ----------------- | --------------------------------------- | ------------- |
| `--k-hue`         | The temperature of every neutral        | 265           |
| `--k-chroma`      | How far the neutrals lean into that hue | 0.003         |
| `--k-accent-hue`  | Focus ring and links                    | 255           |
| `--k-primary`     | The primary fill                        | ink           |
| `--k-font-title`  | Page-title and greeting face            | the text face |
| `--k-title-serif` | 1 when the title face is a serif        | 0             |
| `--k-font-text`   | Text face                               | Geist         |

The fixtures show the range. review, host, authgear and workflow differ only in accent hue. moor takes the warm temperature and Newsreader titles. Warm is hue 85 at chroma 0.008.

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
- A per-product title size, other than the serif title step.
