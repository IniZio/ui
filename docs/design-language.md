# Design language

These rules hold for every component in the package. Tokens live in [`tokens.css`](../src/styles/tokens.css). A product theme sets only the knobs in [Knobs](#knobs).

The look is Graphite with texture. One white pane sits inset on a near-white page, and controls are softly raised or recessed. Every product uses it. A theme changes four things and nothing else.

## Fixed rules

No theme changes these.

- **Two families of texture.** Controls are raised or recessed, at a low amplitude. Raised controls are buttons, selects, the segment thumb, the switch knob, keys, checked boxes, avatars and the current sidebar item. Each has a light from the top, a 1px top highlight and a faint bottom shade. A 9% ring and a two-layer contact shadow sit under it. Recessed controls are fields, text areas, input groups, unchecked boxes, the switch track, the segment well, the meter track and the composer. Each is the ink at 1.6% with an 11% inset ring and a 1px inner shadow. A white lip sits under it.
- **Edges are hairline rings.** An edge is a ring of the ink at 6 to 12% alpha, drawn with `box-shadow`. Components draw no solid borders. On a 2x screen the pane, card and float rings are 0.5px (`--os-hair`).
- **Hairlines mark groups.** A group hairline is the ink at 7%. A table row line is 5.5%. A menu separator is etched. It is a dark line over a light one.
- **Depth is shadow stacks.** Every surface stacks faint layers under its ring, each at 4% or fainter in light, with the shadow tinted from the theme temperature. A pane takes three layers, a card four and a menu or toast five. A dialog or side sheet takes six with a wide 10% drop, over a scrim. A panel or stat card sits on a 4px frame of the page tint with its own hairline. A dialog nests its body in that frame and keeps a 48px foot on the frame.
- **Hover brightens the light. A press sinks it.** Hover lifts the light and deepens the contact shadow. A press turns the light over, swaps the contact shadow for an inner one and drops the label 2px. Raised controls do not scale. Ghost and icon buttons keep the 0.97 press scale.
- **Type is 13/18 in rows and 13/20 in prose.** The face is Inter. Size and weight carry rank, not colour. Weights are 400 for running text and controls, 480 on names, labels and buttons, and 560 on headings. Headings track tighter as they grow. See [Type](#type).
- **One temperature.** Every neutral is one hue and one chroma, `--k-hue` and `--k-chroma`. Fills, rings and hairlines are the ink at an alpha, so they sit right on the page, a pane and a menu alike. Shadows take the hue at a higher chroma.
- **The accent has one job.** It colours the focus ring and links. Checked boxes, switches, meters and the selected fill are ink (`--os-ink`, L 0.205). Status keeps its own fixed hues on the mark only, and the label stays in text colour.
- **Control sizes and radius steps.** A control is 28px high, a small control 24px, and a text input in a form 32px. A control's side padding is 10px and its glyph 14px. Radius steps are 3, 4, 6, 8 and 12px. See [Shape and size](#shape-and-size). A finger gets larger sizes, in [Touch and width](#touch-and-width).
- **Selection is a soft fill.** A selected row or tab is the ink at 6.5% behind it, with ink text. The current sidebar item is a raised white chip. Text, status marks and meter fills keep their colour.
- **Dark is built, not inverted.** The page is L 0.165, a pane L 0.2 and a floating thing L 0.235, so a higher step is a lighter surface. Edges are drawn with light. Rings are white at 6 to 12%, and every raised surface gains a faint top highlight. Contact shadows deepen to 16 to 36% black. Status hues lift their lightness.
- **State changes are quick.** A state change takes 150ms. An overlay enters on the strong ease-out and leaves faster. Nothing animates layout, and a change is never delayed to animate it. See [Motion](#motion).
- **Keys are small raised caps.** A key is 18px high, at least 18px wide, with 5px side padding and the 4px mark corner. It is paper with the raised light, a ring and a 1px bottom edge, and 12px muted text at 400. In a menu a key is bare 12px text. Keys in a row sit 2px apart. The plain variant is bare text in the parent's colour.

### Contrast

The contrast gate holds every theme in light and dark.

- Text holds 4.5:1 on the page, a pane, a float and the hover, pressed, selected and tone fills. It holds 4.5:1 on a field, a well, the frame, the current sidebar item and a badge. It holds 4.5:1 on a button, a key and the tooltip.
- The focus ring and a field's invalid edge hold 3:1, on the page, a pane, a float and the recessed fills.
- A field's resting ring is a faint 11% ring and is not held to 3:1. The label and its place identify the field. The same holds for an unchecked box and a switch that is off. Their resting edges sit near 1.2:1.
- A mark that alone carries meaning, such as the breadcrumb slash, uses `--os-line-strong` and holds 3:1.
- Top-bar steps hold 1.12:1 or more against the step under them.

### Stage

A viewer page puts its content on a stage (`Stage`, `--os-stage`), one step under the well. The content sits on it as raised sheets (`StageSheet`), with the pane paper, the sheet shadow and corner. A document is a page sheet, 760px at most, 32px under the top. A build in an iframe or an editor is a sheet framed 8px in. Below 640px wide the sheets meet the edges with no corner or shadow.

The header and the side panes stay on the pane. The header draws its hairline at all times (`TopBar` `edge="always"`). A side pane casts the shadow of its side onto the stage (`--os-shadow-pane-start` or `--os-shadow-pane-end`). `SplitView` does this by itself from 640px wide. The side pane casts when the main region holds a stage. In a filled view the main region casts when the side pane holds one. The hairline between them goes. An editor in a sheet is a bare `Textarea`.

## Building a screen

Product code composes components. It writes no colour, font size, border or pixel gap of its own. It reads `--os-space-*` for a gap and `Text` for secondary text.

| Rule                         | Detail                                                                                                                                                                                                                                                                                                                                                                                                 |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Frame                        | The top bar and sidebar sit on the page with no edge. The main region is one pane, inset 8px from the window, and scrolls on its own. Below 1024px wide the sidebar is a drawer from the header's toggle, over a scrim. On a phone it waits off the canvas, 300 wide, and the pane is the whole window with no inset, corner or shadow.                                                                |
| Sidebar                      | 220px wide, or the 56px rail: glyphs alone, a tooltip on hover and focus, a count as a dot (or a number with `railCount="number"`), and no group with a heading. Groups fold under a 28px heading. The foot holds the person. From 640 to 1023px wide it is the rail unless the product fixes a form.                                                                                                  |
| Pane header                  | A 48px bar that sticks to the top of the pane: sidebar toggle, breadcrumb and favourite at the start, actions at the end. Its hairline shows only after the pane scrolls. On a phone it pads 8 and clears the safe area, the breadcrumb keeps the current page alone at 16/24, a button with a glyph shows the glyph alone, and a search field folds to its glyph and opens across the bar with focus. |
| One filled primary per layer | A page and each dialog get one filled button, for the action the layer exists for.                                                                                                                                                                                                                                                                                                                     |
| Destructive                  | Danger text in toolbars. The solid red button appears only inside a confirming dialog, as its primary.                                                                                                                                                                                                                                                                                                 |
| Toolbar order                | Quiet, default, disabled, danger, primary. The primary sits last, at the end edge.                                                                                                                                                                                                                                                                                                                     |
| Page head                    | Title, a subtitle on its baseline while it fits whole, else on its own line, a description under it at 72ch, actions on the title line.                                                                                                                                                                                                                                                                |
| Page                         | Narrow 640, default 960, wide fills. Padding 16, children 20 apart. The foot bar is 48 high and sticks to the bottom.                                                                                                                                                                                                                                                                                  |
| Dialog                       | Title, muted text, then the actions at the end of a footer row.                                                                                                                                                                                                                                                                                                                                        |
| Form layout                  | A 96px label column, 12px gap, the control and its messages in the second column.                                                                                                                                                                                                                                                                                                                      |
| Nesting                      | A table or list placed straight in a card gives up its own frame, so a sheet never sits in a sheet.                                                                                                                                                                                                                                                                                                    |

Never:

- A solid border, a heavy rule, or a line between the sidebar or top bar and the pane.
- A solid fill across a selected row.
- Colour on hover, or a status colour on a label.
- A second filled button in one layer.
- A per-product title size, other than the serif title step.

## Type

| Role         | Size / line                       | Weight                       | Use                                       |
| ------------ | --------------------------------- | ---------------------------- | ----------------------------------------- |
| Display      | 28                                | 560, tracking -0.018em       | The one greeting on a home screen.        |
| Page title   | 18 / 28                           | 560, tracking -0.018em       | One per page, in the title face.          |
| Big number   | 28 / 32                           | 560, tabular                 | The figure on a stat card.                |
| Heading      | 16 / 24                           | 560                          | Dialog and side sheet titles.             |
| Section head | 13 / 18                           | 480, tracking -0.01em        | Card and panel titles, the brand.         |
| Body         | 13 / 18 in rows, 13 / 20 in prose | 400, on controls and nav too | Everything else, fields and cells too.    |
| Label        | 13 / 18                           | 480                          | Buttons, field labels, stat labels.       |
| Small        | 12 / 16                           | 400, 480 on heads and badges | Help, errors, column heads, badges, keys. |

- Faces are Inter for text, Geist Mono for code and Newsreader for a serif title. The optional fonts stylesheet ships all three, one variable file each, latin subset, under the SIL Open Font License. The main stylesheet ships no font files.
- A serif title face sets `--k-title-serif: 1`. The page title becomes 22px at 500 and the greeting 34px, because a serif reads smaller. The title tracks -0.012em and sits 1.5px lower to meet the text baseline.
- Ids and numbers use the text face with tabular numerals. Mono is only for code and log lines.
- Mono text never joins characters into ligatures, so `!==` and `=>` keep every character even in a face with contextual alternates.
- Text is softer than the ink, at L 0.32 (dark 0.91). Muted text is L 0.5 (dark 0.72) and faint L 0.53 (dark 0.68). Both hold 4.5:1. Names and values stay in text colour.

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

The radii above are at `--k-radius: 0`. `--k-radius` raises each by role (see [Knobs](#knobs)). A menu's 4px padding plus a 4px item corner meets its 8px corner, so nested corners stay concentric. An inline composer, one row high, takes the control radius plus its 2px padding for the same reason.

Gaps sit on a 4px scale. A lone glyph sits in the centre of its control, and a leading mark on the first line of its label. The alignment gate checks both, and the gaps of every bar, within 0.5px. Sizes are in the [token table](#tokens). The density gate checks the sizes in every rendering a component has. Each component lists its rows in its own `<Name>.gates.ts`, typed by [`gates/density.ts`](../gates/density.ts).

## Touch and width

Two conditions adapt the look, and they are separate. A narrow desktop window gets the phone layout with mouse sizes. A tablet with a trackpad keeps mouse sizes.

| Condition | Query                                                                     | Changes                                                        |
| --------- | ------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Width     | `@media (width < 640px)` phone, `@media (640px <= width < 1024px)` tablet | Layout: the drawer, the rail, list rows, bottom sheets.        |
| Pointer   | `@media (pointer: coarse)`                                                | Sizes: the size and type tokens below take their touch values. |

Under a coarse pointer the size tokens change in [tokens.css](../src/styles/tokens.css), so a component that reads them follows without a rule of its own.

| Role                                       | Mouse                             | Touch            |
| ------------------------------------------ | --------------------------------- | ---------------- |
| Control, small control                     | 28, 24                            | 36, 36           |
| Text input in a form                       | 32                                | 44               |
| Table and list row, column head, menu item | 36, 28, 28                        | 44, 44, 44       |
| Sidebar item                               | 28                                | 40               |
| Toolbar row                                | 40                                | 48               |
| Badge                                      | 20                                | 22               |
| Avatar small, medium                       | 20, 24                            | 24, 28           |
| Glyph                                      | 14                                | 16               |
| Checkbox                                   | 14                                | 18               |
| Switch track, knob, travel                 | 28 by 16, 12, 12                  | 36 by 20, 16, 16 |
| Control side padding                       | 10                                | 12               |
| Body, label and section text               | 13 / 18 in rows, 13 / 20 in prose | 15 / 20          |
| Small text                                 | 12 / 16                           | 13 / 18          |
| Text in an input, select or text area      | 13                                | 16               |

- **Every target takes a 44 by 44 tap.** A control stays 36 to the eye. Its hit area reaches `--os-hit` (44px) on each axis, usually through a centred pseudo-element. A text input cannot grow its hit area that way, so a field is 44 high. A link inside a sentence is exempt, as WCAG 2.5.5 allows.
- **Field text is 16px.** Safari on iOS zooms into a focused field whose text is under 16px. Inputs, selects and text areas read `--os-text-field`.
- **Overlays become bottom sheets on a phone.** Below 640px wide a menu, a popover panel and a dialog span the width on the bottom edge. They take the 12px dialog corner on top, the float surface and shadow, and a 36 by 4 grabber 8px from the top. A sheet stops 48px short of the top (`--os-sheet-gap`) and its body scrolls. It rises 16px (`--os-sheet-rise`) as it fades, on the overlay's own timing, and shows at once from the keyboard or under reduced motion. A menu and a popover sheet have 24px above their content. A dialog keeps its card under the grabber. Dialog and popover footer buttons share the row equally. A submenu opens as a second sheet over the first. The scrim and Escape close only the top sheet, and focus stays in it. A scrim tap closes a dialog. A side sheet takes the full width. Toasts sit 8px in from both sides, and 8px above a save bar while one shows. The save bar docks to the bottom edge, 56 high, with the dialog corner on top.
- **No hover tooltips under a finger.** Under a coarse pointer a tooltip shows on keyboard focus only.
- **Bars and sheets clear the safe area.** Anything pinned to a screen edge pads by `--os-safe-top`, `--os-safe-right`, `--os-safe-bottom` or `--os-safe-left`. They read `env(safe-area-inset-*)` and are 0 without a notch. A product page sets `viewport-fit=cover` to receive them.

The gates run every component at desktop, at a tablet of 820 by 1180 and at a phone of 390 by 844. The tablet and phone have a coarse pointer. The hit-area gate measures every target where a tap lands.

## Motion

Every change belongs to one class. The class sets what moves, for how long and on which curve. Times and curves are tokens in [tokens.css](../src/styles/tokens.css), except the loops.

| Class          | Covers                                                                                                                                                                     | What moves                                                                                                                                                                                                                                                                                | Enter                                                              | Exit                          | Easing                                                                   | From the keyboard                                 | Reduced motion                                                                         |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------- | -------------------------------------------------------------------------------------- |
| State          | Hover, press, focus, selection, a checked box, a switch                                                                                                                    | Colours, fills and shadows. A ghost, icon, tab or switch press scales to 0.97 (`--os-press`). The switch thumb slides. A chevron turns. A progress ring's arc grows.                                                                                                                      | 150ms (`--os-dur-state`). Hover and the focus ring appear at once. | 150ms                         | `--os-ease` for colour, `--os-ease-out` for the press, thumb and chevron | The same                                          | Colours keep their fade. The press scale, thumb slide, chevron turn and arc growth go. |
| Anchored popup | Menu, submenu, context menu, popover, search select                                                                                                                        | Opacity, and scale from 0.96 on the trigger's side. Below 640px wide it is a bottom sheet that rises 16px (`--os-sheet-rise`).                                                                                                                                                            | 180ms (`--os-dur-pop`)                                             | 120ms (`--os-dur-pop-exit`)   | `--os-ease-out`                                                          | At once                                           | Fade only                                                                              |
| Tooltip        | Every tooltip                                                                                                                                                              | Opacity, and scale from 0.97 on the control's side. The first tooltip waits 600ms on hover. Within 400ms of a close, or while one shows, the next shows at once.                                                                                                                          | 125ms (`--os-dur-tip`)                                             | 90ms (`--os-dur-tip-exit`)    | `--os-ease-out`                                                          | At once. Focus shows it. Blur or Escape hides it. | Fade only                                                                              |
| Modal          | Dialog, side sheet, the drawer below 1024px wide, and their scrim                                                                                                          | A dialog grows from 0.96. A side sheet slides in from its edge. Below 640px wide the drawer slides in from the start edge and a dialog rises 16px. The scrim fades.                                                                                                                       | 260ms (`--os-dur-modal`)                                           | 180ms (`--os-dur-modal-exit`) | `--os-ease-out`                                                          | At once                                           | Fade only                                                                              |
| Toast          | Every toast                                                                                                                                                                | Opacity. It rises from its own height plus 16px below. It leaves dropping 8px to 0.98.                                                                                                                                                                                                    | 400ms (`--os-dur-toast`)                                           | 200ms (`--os-dur-toast-exit`) | `--os-ease-toast` (`ease`)                                               | No keyboard open or close                         | Fade only                                                                              |
| Loop           | Spinners, the skeleton shimmer, the timeline pulse, the meter's indeterminate slide, the progress ring                                                                     | Busy spinners in Button and IconButton and the running Status turn once per 1.2s, linear. The progress ring turns once per 900ms, linear. The shimmer runs 2.4s ease-in-out. The pulse dips to 0.5 opacity over 2.4s ease-in-out. The meter slides over 1.4s ease-in-out, back and forth. | Repeats. No token.                                                 | None                          | Raw in the component CSS                                                 | The same                                          | Does not run                                                                           |
| Scroll-linked  | The top bar edge                                                                                                                                                           | The pane header's hairline, drawn over the first 12px of scroll. Without scroll-driven animations the browser shows no line.                                                                                                                                                              | Follows the scroll                                                 | Follows the scroll            | Linear                                                                   | The same                                          | The same                                                                               |
| Layout change  | The sidebar rail switch, a group or tree fold, Disclosure, GroupHeader, a bar that appears (SelectionBar, SaveBar, Banner), the toast stack closing up, the Tabs selection | Nothing. Size and position change at once.                                                                                                                                                                                                                                                | At once                                                            | At once                       | None                                                                     | At once                                           | At once                                                                                |

Nothing animates layout. A chevron that turns beside a fold is a state change, and the fold itself lands at once.

These laws hold across every class. Each names the check that holds it.

| Law | Rule                                                               | Check                                                                                                                                  |
| --- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | A popup's box is final on its first painted frame.                 | [motion-laws.test.mjs](../test/motion-laws.test.mjs), `law 1 box-stable` for every overlay, in React and plain HTML                    |
| 2   | A popup grows from its trigger.                                    | [popup-grow-corner.test.mjs](../test/popup-grow-corner.test.mjs), `grows from its trigger`, for the anchored popups                    |
| 3   | The page never scrolls or changes width because an overlay opened. | [motion-laws.test.mjs](../test/motion-laws.test.mjs), `law 3 page-still`, on the page as is and on a document taller than the window   |
| 4   | Exit is shorter than enter.                                        | [motion-source.test.mjs](../test/motion-source.test.mjs), `law 4 exit-shorter`                                                         |
| 5   | A change is applied at once and never waits for its animation.     | no check yet                                                                                                                           |
| 6   | An open or close from the keyboard does not animate.               | [popup-keyboard-instant.test.mjs](../test/popup-keyboard-instant.test.mjs), `does not animate`, for Menu, ContextMenu and SearchSelect |
| 7   | Reduced motion keeps fades and drops every movement.               | [motion-laws.test.mjs](../test/motion-laws.test.mjs), `law 7 reduced`                                                                  |
| 8   | Overlays move only transform and opacity.                          | [motion-source.test.mjs](../test/motion-source.test.mjs), `law 8 overlay-motion`                                                       |
| 9   | No rule uses `transition: all`.                                    | [motion-source.test.mjs](../test/motion-source.test.mjs), `law 9 no-transition-all`                                                    |

Law 5 has no check yet. A component whose gates file declares an open step is covered by laws 1, 3, 7 and 8 with no edit to a test. Laws 4 and 9 cover every token and every stylesheet.

## Status marks

A small tone mark, then the label in text colour. Each mark reads without colour.

| Glyph              | Shape                     | Colour        |
| ------------------ | ------------------------- | ------------- |
| `status-ok`        | Check in a disc           | `--os-ok`     |
| `status-bad`       | Cross in a disc           | `--os-bad`    |
| `status-warn`      | Exclamation in a triangle | `--os-warn`   |
| `status-attention` | Exclamation in a disc     | `--os-accent` |
| `status-info`      | i in a disc               | `--os-info`   |
| `status-run`       | Turning ring              | `--os-info`   |
| `status-neutral`   | Dot                       | `--os-muted`  |

A badge is a 20px chip with the control corner and a tinted fill in a 7% inset ring. Its text is 12px at 480 in text colour. A tone badge takes its tone's tint and line, and colours only its glyph. The accent badge takes the selected fill. A banner is a card in the same tint with its tone glyph.

## Tokens

Components read only these. A theme never sets one.

| Group     | Tokens                                                                                                                                           | Role                                                                                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Surfaces  | `--os-bg`                                                                                                                                        | Page. L 0.985 at the theme temperature, dark L 0.165.                                                                                    |
|           | `--os-raised`                                                                                                                                    | Pane, card and stat. White, dark L 0.2.                                                                                                  |
|           | `--os-float`                                                                                                                                     | Menu, toast, dialog, side sheet. White, dark L 0.235.                                                                                    |
|           | `--os-sunken`, `--os-hover`, `--os-pressed`                                                                                                      | The ink at 3, 4.5 and 9% (dark 3, 6 and 12%). Disabled fills, hover, press.                                                              |
|           | `--os-control`, `--os-chip`                                                                                                                      | Raised button and key fill. White, dark the pane.                                                                                        |
|           | `--os-field`, `--os-well`                                                                                                                        | Recessed fills: a field at 1.6% of the ink and a segment well at 4% (dark black at 11 and 18%).                                          |
|           | `--os-stage`                                                                                                                                     | Viewer stage, one step under the well: the ink at about 6.9% (dark black at about 27%).                                                  |
|           | `--os-frame`, `--os-frame-ring`                                                                                                                  | The 4px frame round a panel, stat card or dialog, and its hairline.                                                                      |
|           | `--os-nav-current`                                                                                                                               | The current sidebar item. White, dark a lighter step of the page.                                                                        |
|           | `--os-badge`, `--os-badge-ring`                                                                                                                  | Badge tint and its inset ring, the text at 4 and 7%.                                                                                     |
|           | `--os-band`, `--os-bad-frame`                                                                                                                    | A group header band, the text at 2.5% over the pane. The danger section frame, the bad hue at 5% over the pane.                          |
|           | `--os-avatar`                                                                                                                                    | A neutral avatar, the ink at 8%.                                                                                                         |
| Ink       | `--os-ink`                                                                                                                                       | The deepest ink, L 0.205 (dark 0.95). Primary, tooltip, a checked box, the switch on.                                                    |
|           | `--os-text`, `--os-muted`, `--os-faint`, `--os-icon`, `--os-disabled`                                                                            | Text L 0.32, secondary L 0.5, a step under it, glyph grey, inactive.                                                                     |
|           | `--os-on-ink`                                                                                                                                    | The tick on a checked box.                                                                                                               |
| Edges     | `--os-ring`, `--os-line`, `--os-line-row`                                                                                                        | Pane ring 8% (dark 10%), group hairline 7%, row hairline 5.5%.                                                                           |
|           | `--os-line-field`, `--os-line-field-hover`                                                                                                       | Field ring 8%, 14% on hover.                                                                                                             |
|           | `--os-line-strong`                                                                                                                               | A 3:1 mark that alone carries meaning, such as the breadcrumb slash.                                                                     |
|           | `--os-track`, `--os-meter`, `--os-meter-track`                                                                                                   | Switch track off, meter fill and meter track. The ink at 14, 55 and 8%.                                                                  |
| Selection | `--os-selected`, `--os-selected-hover`, `--os-selected-pressed`                                                                                  | The ink at 6.5, 8 and 10% (dark 9, 11 and 13%).                                                                                          |
|           | `--os-on-selected`, `--os-selected-line`                                                                                                         | Text on the selected fill, and the edge of a selected tile.                                                                              |
| Accent    | `--os-focus`, `--os-halo`                                                                                                                        | Focus ring and its soft halo, from `--k-accent-hue`.                                                                                     |
|           | `--os-accent`                                                                                                                                    | Link text.                                                                                                                               |
|           | `--os-accent-fill`, `--os-on-accent`                                                                                                             | A solid accent fill and text on it. No component uses it. It is there for a theme whose primary is the accent.                           |
| Primary   | `--os-primary`, `--os-on-primary`, `--os-primary-hover`                                                                                          | The one lit fill per layer, from `--k-primary`. Text on it, and its hover.                                                               |
|           | `--os-primary-light`, `--os-primary-light-hover`, `--os-primary-light-pressed`                                                                   | The light from the top at rest, on hover and turned over when pressed.                                                                   |
|           | `--os-shadow-primary`, `--os-shadow-primary-hover`, `--os-shadow-primary-pressed`                                                                | Highlight, shade, a ring of the fill mixed with black, and the contact shadow; pressed sinks it.                                         |
| Status    | `--os-ok`, `--os-warn`, `--os-bad`, `--os-info`                                                                                                  | Tone marks. The bad tone is also error text and the invalid ring.                                                                        |
|           | `--os-purple`, `--os-teal`                                                                                                                       | The two label hues beside the status hues. They colour a tag dot and nothing else.                                                       |
|           | `--os-ok-surface`, `--os-warn-surface`, `--os-bad-surface`, `--os-info-surface`                                                                  | Tone tints at 10% (dark 16%), mixed from the tone mark.                                                                                  |
|           | `--os-ok-line`, `--os-warn-line`, `--os-bad-line`, `--os-info-line`                                                                              | The ring of a tone tint.                                                                                                                 |
|           | `--os-bad-fill`, `--os-on-bad`, `--os-bad-light`, `--os-bad-light-hover`, `--os-bad-light-pressed`                                               | The lit destructive button: fill, text and its light per state.                                                                          |
|           | `--os-shadow-bad`, `--os-shadow-bad-hover`, `--os-shadow-bad-pressed`                                                                            | Its highlight, shade, ring and red contact shadow per state.                                                                             |
| Top bar   | `--os-chrome`, `--os-on-chrome`                                                                                                                  | The top bar fill and its text. The page and the ink.                                                                                     |
|           | `--os-chrome-hover`, `--os-chrome-current`                                                                                                       | Hovered and current item. 1.13 and 1.13 squared contrast from the bar.                                                                   |
| Depth     | `--os-hair`, `--os-press-drop`                                                                                                                   | Surface ring width, 1px or 0.5px on a 2x screen. How far a pressed label drops, 2px.                                                     |
|           | `--os-control-light`, `--os-control-light-hover`, `--os-control-light-pressed`                                                                   | The light on a raised control: a white top fading by 45%, over a faint ink wash. Pressed turns it over.                                  |
|           | `--os-shadow-control`, `--os-shadow-control-hover`, `--os-shadow-control-pressed`                                                                | Top highlight, bottom shade, 9% ring, two contact layers. Hover deepens them; pressed swaps them for an inner shadow.                    |
|           | `--os-shadow-control-focus`, `--os-shadow-disabled`                                                                                              | A raised control with the focus ring and halo outside it. A disabled control: a flat hairline.                                           |
|           | `--os-shadow-field`, `--os-shadow-field-hover`                                                                                                   | Recessed field: 11% inset ring, inner shadow, white lip. Hover strengthens the ring.                                                     |
|           | `--os-shadow-focus`, `--os-shadow-invalid`, `--os-shadow-invalid-focus`                                                                          | Focus is an inset accent ring and a 3px halo. Invalid is an inset bad ring, with a bad halo when focused.                                |
|           | `--os-shadow-well`, `--os-thumb`, `--os-shadow-thumb`                                                                                            | Segment well, and the raised thumb that sits in it.                                                                                      |
|           | `--os-shadow-check`, `--os-check-light`, `--os-shadow-check-on`                                                                                  | Unchecked box (recessed), the light and edge of a checked one (raised ink).                                                              |
|           | `--os-shadow-track`, `--os-shadow-track-on`, `--os-knob`, `--os-shadow-knob`, `--os-knob-on`, `--os-shadow-knob-on`                              | Switch track off and on, and its raised knob per state.                                                                                  |
|           | `--os-key`, `--os-shadow-key`                                                                                                                    | The light and edge of a key.                                                                                                             |
|           | `--os-shadow-pane`, `--os-shadow-sheet`, `--os-shadow-framed`                                                                                    | App pane: ring and three layers. Card: ring and four layers. Panel and stat: the card inside its frame.                                  |
|           | `--os-shadow-pane-start`, `--os-shadow-pane-end`                                                                                                 | A side pane casting onto a stage, away from itself. Three well layers: hair/2, 2/4 and 4/12px.                                           |
|           | `--os-shadow-composer`, `--os-shadow-composer-lift`                                                                                              | A hero composer at rest and with focus inside. A 0.5px ring and three drops, 1/1, 3/8 and 12/32px, deeper when lifted.                   |
|           | `--os-shadow-float`                                                                                                                              | Menu and toast. The ring, a top highlight and five layers.                                                                               |
|           | `--os-shadow-modal`                                                                                                                              | Dialog and side sheet. The float stack and a wide 10% drop.                                                                              |
|           | `--os-tip`, `--os-tip-light`, `--os-on-tip`, `--os-shadow-tip`                                                                                   | Tooltip. Ink with a soft light in light, a float in dark.                                                                                |
|           | `--os-etch-top`, `--os-etch-bottom`                                                                                                              | The two lines of an etched separator.                                                                                                    |
|           | `--os-highlight`, `--os-shadow-frame`, `--os-shadow-segment-pressed`                                                                             | The top highlight, the nested frame (hairline ring and highlight) and a pressed segment of a filter chip (etched side and inner shadow). |
|           | `--os-shadow-nav-current`                                                                                                                        | The current sidebar item, raised.                                                                                                        |
|           | `--os-avatar-light`, `--os-shadow-avatar`, `--os-shadow-mark`                                                                                    | Avatar light and edge, and the edge on a filled mark.                                                                                    |
|           | `--os-shadow-meter`, `--os-meter-light`, `--os-shadow-meter-fill`                                                                                | Meter track (recessed), the sheen and bottom shade of its fill.                                                                          |
|           | `--os-scrim`                                                                                                                                     | Behind a dialog or side sheet. Ink at 16%, dark black at 55%.                                                                            |
|           | `--os-wash`                                                                                                                                      | Over what a drop target takes over. The page at 88%.                                                                                     |
| Radius    | `--os-radius-check`, `--os-radius-mark`, `--os-radius-control`, `--os-radius-sheet`, `--os-radius-pane`, `--os-radius-modal`, `--os-radius-full` | 3px, 4px, 6px, 8px, 12px, 12px, 999px. See [Shape and size](#shape-and-size).                                                            |
| Space     | `--os-space-1`, `--os-space-2`, `--os-space-3`, `--os-space-4`, `--os-space-5`, `--os-space-6`, `--os-space-7`, `--os-space-8`                   | 4px, 8px, 12px, 16px, 20px, 24px, 32px, 40px.                                                                                            |
| Size      | `--os-h-control`, `--os-h-control-sm`, `--os-h-field`, `--os-pad-control`                                                                        | Control 28px, small control 24px, a text input in a form 32px. A control pads its sides 10px.                                            |
|           | `--os-h-row`, `--os-h-head`, `--os-h-head-fine`, `--os-h-list-row`, `--os-h-toolbar`                                                             | Table and list row 36px on a 36px pitch, column head row 28px, which `-fine` keeps under a finger, toolbar row 40px.                     |
|           | `--os-pad-list-row`                                                                                                                              | A phone list row pads 8px above its first line and under its last, 6px when compact.                                                     |
|           | `--os-h-pane-head`, `--os-h-title-bar`, `--os-w-sidebar`, `--os-h-nav`, `--os-pad-side`                                                          | Card head 48px, top bar 48px, sidebar 220px wide with 28px items and an 8px inset.                                                       |
|           | `--os-glyph`, `--os-h-meter`, `--os-h-menu-item`, `--os-h-badge`, `--os-h-key`                                                                   | Icon 14px, meter track 5px high, menu item 28px, badge 20px, key 18px.                                                                   |
|           | `--os-size-avatar-xs`, `--os-size-avatar-sm`, `--os-size-avatar-md`, `--os-size-avatar-lg`                                                       | Avatar 16px, 20px, 24px and 32px.                                                                                                        |
|           | `--os-size-check`, `--os-switch-w`, `--os-switch-h`, `--os-switch-knob`, `--os-switch-travel`                                                    | Checkbox 14px. Switch track 28 by 16px, knob 12px, travel 12px.                                                                          |
|           | `--os-hit`, `--os-safe-top`, `--os-safe-right`, `--os-safe-bottom`, `--os-safe-left`                                                             | Touch hit area 44px. The screen's safe-area insets, 0 without a notch.                                                                   |
|           | `--os-pad-pane`, `--os-pad-dialog`, `--os-gap-section`                                                                                           | Pane padding 16px, dialog and side sheet padding 20px, the gap under a section title 8px.                                                |
| Type      | `--os-font-text`, `--os-font-title`, `--os-font-mono`                                                                                            | Text, title and mono faces from the knobs. Mono is Geist Mono.                                                                           |
|           | `--os-text-field`                                                                                                                                | Text in an input, select or text area. Body size, 16px under a coarse pointer.                                                           |
|           | `--os-text-reading`                                                                                                                              | Prose in a conversation message. Body size unless a theme sets it a step larger.                                                         |
|           | `--os-text-body`, `--os-lh-body`, `--os-lh-row`, `--os-weight-ui`                                                                                | Body 13 / 20 in prose and 13 / 18 in rows. Controls and nav at 400.                                                                      |
|           | `--os-text-label`, `--os-lh-label`, `--os-weight-strong`                                                                                         | Label 13 / 18 at 480.                                                                                                                    |
|           | `--os-text-small`, `--os-lh-small`                                                                                                               | Small 12 / 16.                                                                                                                           |
|           | `--os-text-section`, `--os-lh-section`, `--os-tracking-section`                                                                                  | Section head 13 / 18, -0.01em.                                                                                                           |
|           | `--os-text-heading`, `--os-lh-heading`, `--os-weight-head`                                                                                       | Heading 16 / 24 at 560.                                                                                                                  |
|           | `--os-text-title`, `--os-lh-title`, `--os-tracking-title`, `--os-weight-title`, `--os-title-shift`                                               | Page title 18 / 28 at 560, -0.018em. A serif title is 22 at 500, -0.012em, 1.5px lower.                                                  |
|           | `--os-text-display`, `--os-tracking-display`                                                                                                     | Greeting 28, -0.018em. A serif greeting is 34.                                                                                           |
|           | `--os-text-number`, `--os-lh-number`                                                                                                             | Stat figure 28 / 32.                                                                                                                     |
| Motion    | `--os-ease`, `--os-ease-out`, `--os-ease-toast`                                                                                                  | `cubic-bezier(0.4, 0, 0.2, 1)` for colour, `(0.23, 1, 0.32, 1)` to move, `ease` for a toast.                                             |
|           | `--os-dur-state`, `--os-press`                                                                                                                   | A state change 150ms. A ghost or icon press scales to 0.97.                                                                              |
|           | `--os-dur-pop`, `--os-dur-pop-exit`                                                                                                              | Menu in 180ms, out 120ms, from 0.96.                                                                                                     |
|           | `--os-dur-tip`, `--os-dur-tip-exit`                                                                                                              | Tooltip in 125ms, out 90ms, from 0.97.                                                                                                   |
|           | `--os-dur-modal`, `--os-dur-modal-exit`                                                                                                          | Dialog, sheet and scrim in 260ms, out 180ms.                                                                                             |
|           | `--os-dur-toast`, `--os-dur-toast-exit`                                                                                                          | Toast in 400ms, out 200ms. Reduced motion drops movement.                                                                                |
| Layers    | `--os-z-sticky`, `--os-z-pop`, `--os-z-modal`, `--os-z-toast`                                                                                    | 10, 50, 100, 200.                                                                                                                        |

## Knobs

A theme sets only these, in at most 15 declarations.

| Knob                | Changes                                                                                                                       | Default                                           |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `--k-hue`           | The temperature of every neutral                                                                                              | 265                                               |
| `--k-chroma`        | How far the neutrals lean into that hue                                                                                       | 0.003                                             |
| `--k-accent-hue`    | Focus ring and links                                                                                                          | 255                                               |
| `--k-primary`       | The primary fill                                                                                                              | ink (`--os-text`)                                 |
| `--k-font-title`    | Page-title and greeting face                                                                                                  | the text face                                     |
| `--k-title-serif`   | 1 when the title face is a serif                                                                                              | 0                                                 |
| `--k-font-text`     | Text face                                                                                                                     | Inter                                             |
| `--k-density`       | Row, nav, head, menu and toolbar heights on a fine pointer; 1 is compact                                                      | 0                                                 |
| `--k-font-mono`     | Mono face                                                                                                                     | Geist Mono                                        |
| `--k-radius`        | Corner radius by role. Per step: check +1.5px, mark +2px, control +4px, sheet +6px, pane +4px, modal +4px. Full does not move | 0 (1 is controls 10, sheets 14, pane 16, marks 6) |
| `--k-title-size`    | Page-title size. The line height stays 28px                                                                                   | 18px, 22px with `--k-title-serif: 1`              |
| `--k-title-weight`  | Page-title weight                                                                                                             | 560, 500 with `--k-title-serif: 1`                |
| `--k-weight-text`   | Weight of controls and nav (`--os-weight-ui`)                                                                                 | 400                                               |
| `--k-canvas-chroma` | Chroma of the page behind the main pane alone. Dark takes 0.9 of it, as the neutrals do. Light lightness is 0.985 − 1.1 × it  | the neutral chroma, at most 0.007 in light        |
| `--k-weight-strong` | Strong weight (`--os-weight-strong`)                                                                                          | 480                                               |
| `--k-accent-chroma` | Chroma of every accent token. Dark takes 0.15 / 0.19 of it, so the default changes nothing. White text holds 4.5:1 from 0.08  | 0.19                                              |

## Themes

A theme is four choices on the fixed rules. It is one block of knobs inside `@layer os.tokens`. [Theme knobs](../README.md#theme-knobs) shows how a product loads one.

1. **Temperature.** `--k-hue` and `--k-chroma` tint every neutral. That covers the page, panes, ink, rings and fills.
2. **Accent hue.** `--k-accent-hue` colours the focus ring and links.
3. **Primary action.** `--k-primary` fills the one primary button per layer. It is ink unless set. Text on it turns dark when the fill is light.
4. **Title face.** `--k-font-title` sets the page title and greeting face. A serif sets `--k-title-serif: 1` too.

`--k-font-text` changes the text face. It exists so a product can keep its own font while it moves pages over. It is not one of the four choices. `--k-density: 1` is compact. It gives 28px rows, 24px nav rows and table heads, 26px menu items and a 36px toolbar on a fine pointer. Touch sizes do not change. A phone list row is the exception, and follows the knob under a finger too. Its floor is 60px at 0 and 48px at 0.5, and never under the 44px tap size. It pads 8px above its first line and under its last at 0, and 6px at 1 and beyond (`--os-pad-list-row`). The lines of one row sit 2px apart, so a second line reads as part of its own row. A row taller than the floor is its content plus that padding. At 1 a one-line row is 44px and a two-line row 48px, or 52px under a finger. `--k-radius`, `--k-font-mono`, `--k-title-size`, `--k-title-weight`, `--k-weight-text`, `--k-weight-strong`, `--k-canvas-chroma` and `--k-accent-chroma` follow the same rule. Each default leaves every token as it was.

Six fixtures in [`fixtures/themes`](../fixtures/themes) show the range. They are test themes, not part of the package.

| Fixture           | Temperature                   | Accent hue | Primary | Title face       |
| ----------------- | ----------------------------- | ---------- | ------- | ---------------- |
| default (no file) | cool, hue 265 at chroma 0.003 | 255        | ink     | Inter            |
| review            | cool, hue 265 at chroma 0.003 | 262        | ink     | Inter            |
| host              | cool, hue 265 at chroma 0.003 | 268        | ink     | Inter            |
| authgear          | cool, hue 265 at chroma 0.003 | 260        | ink     | Inter            |
| workflow          | cool, hue 265 at chroma 0.003 | 177        | ink     | Inter            |
| moor              | warm, hue 85 at chroma 0.008  | 255        | ink     | Newsreader serif |

No fixture sets `--k-primary`, so every one keeps the ink primary.
