# Design language

These rules hold for every component in the package. Tokens live in [`tokens.css`](../src/styles/tokens.css). A product theme sets only the knobs in [Knobs](#knobs).

The look is Graphite. One white pane sits inset on a near-white page. Every product uses it. A theme changes four things and nothing else.

## Fixed rules

No theme changes these.

- **Edges are rings.** An edge is a 1px ring of the ink at 5.5 to 14% alpha, drawn with `box-shadow`. Components draw no solid borders. A pane, card and menu ring is 8%, dark 10%. A button ring is 10%.
- **Hairlines mark groups.** A group hairline is the ink at 7%. A table row line is 5.5%. A column head row and a card foot get a hairline. A card head, the sidebar and the top bar get none.
- **Depth is shadow stacks.** A floating thing stacks faint layers under its ring. Each layer is 8% or fainter in light. A menu or toast takes 1px at 2%, `0 4px 8px -4px` at 4% and `0 16px 24px -8px` at 8%. A dialog or side sheet takes 1px at 2%, `0 8px 16px -4px` at 4% and `0 24px 32px -8px` at 8%, over a scrim. A pane or card has the ring only.
- **Buttons are lit.** A default button is paper with a 10% ring and a 1px contact shadow at 3%. The primary is a solid fill with a light from the top, a top highlight, a bottom shade and a two-layer contact shadow. The fill is ink unless the theme sets `--k-primary`. The destructive button is lit the same way in red.
- **Type is 13/18 in rows and 13/20 in prose.** Size and weight carry rank, not colour. Weights are 400 for running text, 450 on controls and nav, 510 on names, labels and buttons, and 600 on headings. Headings track tighter as they grow. See [Type](#type).
- **One temperature.** Every neutral is one hue and one chroma, `--k-hue` and `--k-chroma`. Fills, rings and hairlines are the ink at an alpha, so they sit right on the page, a pane and a menu alike.
- **The accent has one job.** It colours the focus ring and links. Checked boxes, switches, meters, avatars and the selected fill are ink. Status keeps its own fixed hues on the mark only, and the label stays in text colour.
- **Control sizes and radius steps.** A control is 28px high, a small control 24px, and a text input in a form 32px. A control's side padding is 10px and its glyph 14px. Radius steps are 3, 4, 6, 8 and 12px. See [Shape and size](#shape-and-size).
- **Selection is a soft fill.** A selected row, nav item or tab is the ink at 6.5% behind it, with ink text. Text, status marks and meter fills keep their colour. No solid fill marks a selection.
- **Dark is built, not inverted.** The page is L 0.165, a pane L 0.2 and a floating thing L 0.235, so a higher step is a lighter surface. Rings turn white at 8 to 14%. A pane, button and float gain a faint top highlight. Shadows sit only under floating things. Status hues lift their lightness.
- **State changes are quick.** Fills, colours and a field's ring change over 150ms on `cubic-bezier(0.4, 0, 0.2, 1)`. Movement uses the strong ease-out `cubic-bezier(0.23, 1, 0.32, 1)`. A press scales the control to 0.97 over 150ms and releases. A switch thumb slides over 150ms. Hover and the focus ring appear at once and fade out over 150ms. Overlays enter on the ease-out and leave faster. A menu grows from 0.96 at its trigger's side over 180ms and leaves over 120ms. A tooltip grows from 0.97 over 125ms and leaves over 90ms. The first tooltip waits 600ms, and the next one within 400ms shows at once. A dialog grows from 0.96 with its scrim over 260ms and leaves over 180ms. A side sheet slides over the same times. A toast rises from below over 400ms on `ease`. It leaves over 200ms, dropping 8px to 0.98. A menu, dialog or sheet opened or closed from the keyboard does not animate. Reduced motion keeps the fades and drops every movement. It removes the press scale, the growth and the slide. Only transform and opacity move on overlays, and nothing animates layout. A change is never delayed to animate it.
- **Keys are quiet chips.** A key is 18px high, at least 18px wide, with 5px side padding (4px in a menu) and the 4px mark corner. It is paper with an 8% ring, and 12px muted text at 450 (11px in a menu). Keys in a row sit 2px apart. The plain variant is bare text in the parent's colour.

### Contrast

The contrast gate holds every theme in light and dark.

- Text holds 4.5:1 on the page, a pane, a float and the hover, pressed, selected and tone fills.
- The focus ring and a field's invalid edge hold 3:1.
- A field's resting ring is a faint 8% ring and is not held to 3:1. The label and its place identify the field.
- A mark that alone carries meaning, such as the breadcrumb chevron, uses `--os-line-strong` and holds 3:1.
- Top-bar steps hold 1.12:1 or more against the step under them.

## Building a screen

Product code composes components. It writes no colour, font size, border or pixel gap of its own. It reads `--os-space-*` for a gap and `Text` for secondary text.

| Rule                         | Detail                                                                                                                                  |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Frame                        | The top bar and sidebar sit on the page with no edge. The main region is one pane, inset 8px from the window, and scrolls on its own.   |
| One filled primary per layer | A page and each dialog get one filled button, for the action the layer exists for.                                                      |
| Destructive                  | Danger text in toolbars. The solid red button appears only inside a confirming dialog, as its primary.                                  |
| Toolbar order                | Quiet, default, disabled, danger, primary. The primary sits last, at the end edge.                                                      |
| Page head                    | Title, a subtitle on its baseline while it fits whole, else on its own line, a description under it at 72ch, actions on the title line. |
| Page                         | Narrow 640, default 960, wide fills. Padding 16, children 20 apart. The foot bar is 48 high and sticks to the bottom.                   |
| Dialog                       | Title, muted text, then the actions at the end of a footer row.                                                                         |
| Form layout                  | A 96px label column, 12px gap, the control and its messages in the second column.                                                       |
| Nesting                      | A table or list placed straight in a card gives up its own frame, so a sheet never sits in a sheet.                                     |

Never:

- A solid border, a heavy rule, or a line between the sidebar or top bar and the pane.
- A solid fill across a selected row.
- Colour on hover, or a status colour on a label.
- A second filled button in one layer.
- A per-product title size, other than the serif title step.

## Type

| Role         | Size / line                       | Weight                       | Use                                       |
| ------------ | --------------------------------- | ---------------------------- | ----------------------------------------- |
| Display      | 28                                | 600, tracking -0.03em        | The one greeting on a home screen.        |
| Page title   | 18 / 28                           | 600, tracking -0.02em        | One per page, in the title face.          |
| Big number   | 28 / 32                           | 600, tabular                 | The figure on a stat card.                |
| Heading      | 16 / 24                           | 600                          | Dialog and side sheet titles.             |
| Section head | 13 / 18                           | 510, tracking -0.01em        | Card and panel titles, the brand.         |
| Body         | 13 / 18 in rows, 13 / 20 in prose | 400, 450 on controls and nav | Everything else, fields and cells too.    |
| Label        | 13 / 18                           | 510                          | Buttons, field labels, stat labels.       |
| Small        | 12 / 16                           | 400, 510 on heads and badges | Help, errors, column heads, badges, keys. |

- Faces are Geist for text, Geist Mono for code and Newsreader for a serif title. The optional fonts stylesheet ships all three, one variable file each, latin subset, under the SIL Open Font License. The main stylesheet ships no font files.
- A serif title face sets `--k-title-serif: 1`. The page title becomes 22px at 500 and the greeting 34px, with less negative tracking, because a serif reads smaller.
- Ids and numbers use the text face with tabular numerals. Mono is only for code and log lines.
- Muted and faint text hold 4.5:1. Names and values stay in text colour.

## Shape and size

| Role                                                    | Radius | Token                 |
| ------------------------------------------------------- | ------ | --------------------- |
| Checkbox                                                | 3      | `--os-radius-check`   |
| Key, menu item, skeleton line                           | 4      | `--os-radius-mark`    |
| Button, field, tab, nav item, badge, table row, tooltip | 6      | `--os-radius-control` |
| Card, menu, toast, banner, composer, list row           | 8      | `--os-radius-sheet`   |
| The main pane                                           | 12     | `--os-radius-pane`    |
| Dialog, side sheet's inner corners                      | 12     | `--os-radius-modal`   |
| Switch track and knob, avatar, meter                    | full   | `--os-radius-full`    |

A menu's 4px padding plus a 4px item corner meets its 8px corner, so nested corners stay concentric.

Gaps sit on a 4px scale. Sizes are in the [token table](#tokens). The density gate checks the sizes in every rendering a component has. Each component lists its rows in its own `<Name>.gates.ts`, typed by [`gates/density.ts`](../gates/density.ts).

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

A badge is a 20px chip with the control corner, a hairline and 12px text at 510 in text colour. A tone badge takes its tone's tint and line, and colours only its glyph. The accent badge takes the selected fill. A banner is a card in the same tint with its tone glyph.

## Tokens

Components read only these. A theme never sets one.

| Group     | Tokens                                                                                                                                           | Role                                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| Surfaces  | `--os-bg`                                                                                                                                        | Page. L 0.985 at the theme temperature, dark L 0.165.                                                          |
|           | `--os-raised`                                                                                                                                    | Pane, card and stat. White, dark L 0.2.                                                                        |
|           | `--os-float`                                                                                                                                     | Menu, toast, dialog, side sheet. White, dark L 0.235.                                                          |
|           | `--os-sunken`, `--os-hover`, `--os-pressed`                                                                                                      | The ink at 3, 4 and 9% (dark 3, 6 and 12%). Wells and disabled fields, hover, press.                           |
|           | `--os-field`, `--os-control`, `--os-control-hover`, `--os-chip`, `--os-thumb`                                                                    | Field, button, key and segment fills. White in light, the ink at 3 to 12% in dark.                             |
| Ink       | `--os-text`, `--os-muted`, `--os-faint`, `--os-icon`, `--os-disabled`                                                                            | Text, secondary text, a step under it, glyph grey, inactive.                                                   |
|           | `--os-on-ink`, `--os-knob`                                                                                                                       | The tick on a checked box, the switch knob.                                                                    |
| Edges     | `--os-ring`, `--os-line`, `--os-line-row`                                                                                                        | Pane ring 8% (dark 10%), group hairline 7%, row hairline 5.5%.                                                 |
|           | `--os-line-field`, `--os-line-field-hover`                                                                                                       | Field ring 8%, 14% on hover.                                                                                   |
|           | `--os-line-strong`                                                                                                                               | A 3:1 mark that alone carries meaning, such as the breadcrumb chevron.                                         |
|           | `--os-track`, `--os-meter`, `--os-meter-track`                                                                                                   | Switch track off, meter fill and meter track. The ink at 14, 55 and 8%.                                        |
| Selection | `--os-selected`, `--os-selected-hover`, `--os-selected-pressed`                                                                                  | The ink at 6.5, 8 and 10% (dark 9, 11 and 13%).                                                                |
|           | `--os-on-selected`, `--os-selected-line`                                                                                                         | Text on the selected fill, and the edge of a selected tile.                                                    |
| Accent    | `--os-focus`, `--os-halo`                                                                                                                        | Focus ring and its soft halo, from `--k-accent-hue`.                                                           |
|           | `--os-accent`                                                                                                                                    | Link text.                                                                                                     |
|           | `--os-accent-fill`, `--os-on-accent`                                                                                                             | A solid accent fill and text on it. No component uses it. It is there for a theme whose primary is the accent. |
| Primary   | `--os-primary`, `--os-on-primary`, `--os-primary-hover`                                                                                          | The one lit fill per layer, from `--k-primary`. Text on it, and its hover.                                     |
|           | `--os-primary-light`, `--os-shadow-primary`                                                                                                      | The light from the top, the highlight, shade, ring and contact shadow.                                         |
| Status    | `--os-ok`, `--os-warn`, `--os-bad`, `--os-info`                                                                                                  | Tone marks. The bad tone is also error text and the invalid ring.                                              |
|           | `--os-ok-surface`, `--os-warn-surface`, `--os-bad-surface`, `--os-info-surface`                                                                  | Tone tints at 10% (dark 16%).                                                                                  |
|           | `--os-ok-line`, `--os-warn-line`, `--os-bad-line`, `--os-info-line`                                                                              | The ring of a tone tint.                                                                                       |
|           | `--os-bad-fill`, `--os-on-bad`, `--os-bad-fill-hover`, `--os-shadow-bad`                                                                         | The lit destructive button.                                                                                    |
| Top bar   | `--os-chrome`, `--os-on-chrome`                                                                                                                  | The top bar fill and its text. The page and the ink.                                                           |
|           | `--os-chrome-hover`, `--os-chrome-current`                                                                                                       | Hovered and current item. 1.13 and 1.13 squared contrast from the bar.                                         |
| Depth     | `--os-shadow-sheet`                                                                                                                              | Pane and card. The ring, and a 4% top highlight in dark.                                                       |
|           | `--os-shadow-control`                                                                                                                            | Default button. A 10% ring and a 3% contact layer.                                                             |
|           | `--os-shadow-field`, `--os-shadow-field-hover`                                                                                                   | Field ring at rest and on hover.                                                                               |
|           | `--os-shadow-focus`, `--os-shadow-invalid`                                                                                                       | Field focus is a 1px accent ring and a 3px halo. Invalid is a 1px bad ring.                                    |
|           | `--os-shadow-chip`, `--os-shadow-thumb`, `--os-shadow-knob`                                                                                      | Key and badge chip, segment thumb, switch knob.                                                                |
|           | `--os-shadow-float`                                                                                                                              | Menu and toast. The ring and three layers.                                                                     |
|           | `--os-shadow-modal`                                                                                                                              | Dialog and side sheet. The ring and three deeper layers.                                                       |
|           | `--os-tip`, `--os-on-tip`, `--os-shadow-tip`                                                                                                     | Tooltip. Ink in light, a float in dark.                                                                        |
|           | `--os-scrim`                                                                                                                                     | Behind a dialog or side sheet. Ink at 16%, dark black at 55%.                                                  |
| Radius    | `--os-radius-check`, `--os-radius-mark`, `--os-radius-control`, `--os-radius-sheet`, `--os-radius-pane`, `--os-radius-modal`, `--os-radius-full` | 3px, 4px, 6px, 8px, 12px, 12px, 999px. See [Shape and size](#shape-and-size).                                  |
| Space     | `--os-space-1`, `--os-space-2`, `--os-space-3`, `--os-space-4`, `--os-space-5`, `--os-space-6`, `--os-space-7`, `--os-space-8`                   | 4px, 8px, 12px, 16px, 20px, 24px, 32px, 40px.                                                                  |
| Size      | `--os-h-control`, `--os-h-control-sm`, `--os-h-field`, `--os-pad-control`                                                                        | Control 28px, small control 24px, a text input in a form 32px. A control pads its sides 10px.                  |
|           | `--os-h-row`, `--os-h-head`, `--os-h-toolbar`                                                                                                    | Table and list row 36px on a 36px pitch, column head row 28px, toolbar row 40px.                               |
|           | `--os-h-pane-head`, `--os-h-title-bar`, `--os-w-sidebar`, `--os-h-nav`, `--os-pad-side`                                                          | Card head 48px, top bar 48px, sidebar 220px wide with 28px items and an 8px inset.                             |
|           | `--os-glyph`, `--os-h-meter`, `--os-h-menu-item`, `--os-h-badge`, `--os-h-key`                                                                   | Icon 14px, meter track 5px high, menu item 28px, badge 20px, key 18px.                                         |
|           | `--os-size-avatar-sm`, `--os-size-avatar-md`, `--os-size-avatar-lg`                                                                              | Avatar 20px, 24px and 32px.                                                                                    |
|           | `--os-pad-pane`, `--os-pad-dialog`, `--os-gap-section`                                                                                           | Pane padding 16px, dialog and side sheet padding 20px, the gap under a section title 8px.                      |
| Type      | `--os-font-text`, `--os-font-title`, `--os-font-mono`                                                                                            | Text face and title face from the knobs. Mono is Geist Mono.                                                   |
|           | `--os-text-body`, `--os-lh-body`, `--os-lh-row`, `--os-weight-ui`                                                                                | Body 13 / 20 in prose and 13 / 18 in rows. Controls and nav at 450.                                            |
|           | `--os-text-label`, `--os-lh-label`, `--os-weight-strong`                                                                                         | Label 13 / 18 at 510.                                                                                          |
|           | `--os-text-small`, `--os-lh-small`                                                                                                               | Small 12 / 16.                                                                                                 |
|           | `--os-text-section`, `--os-lh-section`, `--os-tracking-section`                                                                                  | Section head 13 / 18, -0.01em.                                                                                 |
|           | `--os-text-heading`, `--os-lh-heading`, `--os-weight-head`                                                                                       | Heading 16 / 24 at 600.                                                                                        |
|           | `--os-text-title`, `--os-lh-title`, `--os-tracking-title`, `--os-weight-title`                                                                   | Page title 18 / 28 at 600, -0.02em. A serif title is 22 at 500.                                                |
|           | `--os-text-display`, `--os-tracking-display`                                                                                                     | Greeting 28, -0.03em. A serif greeting is 34.                                                                  |
|           | `--os-text-number`, `--os-lh-number`                                                                                                             | Stat figure 28 / 32.                                                                                           |
| Motion    | `--os-ease`, `--os-ease-out`, `--os-ease-toast`                                                                                                  | `cubic-bezier(0.4, 0, 0.2, 1)` for colour, `(0.23, 1, 0.32, 1)` to move, `ease` for a toast.                   |
|           | `--os-dur-state`, `--os-press`                                                                                                                   | A state change 150ms. A press scales to 0.97.                                                                  |
|           | `--os-dur-pop`, `--os-dur-pop-exit`                                                                                                              | Menu in 180ms, out 120ms, from 0.96.                                                                           |
|           | `--os-dur-tip`, `--os-dur-tip-exit`                                                                                                              | Tooltip in 125ms, out 90ms, from 0.97.                                                                         |
|           | `--os-dur-modal`, `--os-dur-modal-exit`                                                                                                          | Dialog, sheet and scrim in 260ms, out 180ms.                                                                   |
|           | `--os-dur-toast`, `--os-dur-toast-exit`                                                                                                          | Toast in 400ms, out 200ms. Reduced motion drops movement.                                                      |
| Layers    | `--os-z-sticky`, `--os-z-pop`, `--os-z-modal`, `--os-z-toast`                                                                                    | 10, 50, 100, 200.                                                                                              |

## Knobs

A theme sets only these, in at most 15 declarations.

| Knob              | Changes                                 | Default           |
| ----------------- | --------------------------------------- | ----------------- |
| `--k-hue`         | The temperature of every neutral        | 265               |
| `--k-chroma`      | How far the neutrals lean into that hue | 0.003             |
| `--k-accent-hue`  | Focus ring and links                    | 255               |
| `--k-primary`     | The primary fill                        | ink (`--os-text`) |
| `--k-font-title`  | Page-title and greeting face            | the text face     |
| `--k-title-serif` | 1 when the title face is a serif        | 0                 |
| `--k-font-text`   | Text face                               | Geist             |

## Themes

A theme is four choices on the fixed rules. It is one block of knobs inside `@layer os.tokens`. [Theme knobs](../README.md#theme-knobs) shows how a product loads one.

1. **Temperature.** `--k-hue` and `--k-chroma` tint every neutral. That covers the page, panes, ink, rings and fills.
2. **Accent hue.** `--k-accent-hue` colours the focus ring and links.
3. **Primary action.** `--k-primary` fills the one primary button per layer. It is ink unless set. Text on it turns dark when the fill is light.
4. **Title face.** `--k-font-title` sets the page title and greeting face. A serif sets `--k-title-serif: 1` too.

`--k-font-text` changes the text face. It exists so a product can keep its own font while it moves pages over. It is not one of the four choices.

Six fixtures in [`fixtures/themes`](../fixtures/themes) show the range. They are test themes, not part of the package.

| Fixture           | Temperature                   | Accent hue | Primary | Title face       |
| ----------------- | ----------------------------- | ---------- | ------- | ---------------- |
| default (no file) | cool, hue 265 at chroma 0.003 | 255        | ink     | Geist            |
| review                | cool, hue 265 at chroma 0.003 | 262        | ink     | Geist            |
| host                | cool, hue 265 at chroma 0.003 | 268        | ink     | Geist            |
| authgear          | cool, hue 265 at chroma 0.003 | 260        | ink     | Geist            |
| workflow             | cool, hue 265 at chroma 0.003 | 177        | ink     | Geist            |
| moor              | warm, hue 85 at chroma 0.008  | 255        | ink     | Newsreader serif |

No fixture sets `--k-primary`, so every one keeps the ink primary.
