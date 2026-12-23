# Plain HTML

A plain-HTML product uses the same stylesheet as a React product. It writes the `os-*` markup itself, for example from Go templates. Overlays use the browser's own dialog and popover. One small script covers what the browser lacks.

## Load the package

The package exports five files for plain HTML. They are os.css, base.css, fonts.css, icons.svg and os.js. Copy them from `dist/` and serve them from the product's own origin.

A product built only from the package loads base.css before os.css. base.css styles the page itself. It sets the reset, body font, colour and background, selection, links and focus ring.

```html
<link rel="stylesheet" href="/static/os/fonts.css" />
<link rel="stylesheet" href="/static/os/base.css" />
<link rel="stylesheet" href="/static/os/os.css" />
<script src="/static/os/os.js" defer></script>
```

A product that keeps its own page styles leaves base.css out. os.css then changes only package elements. Those carry an `os-*` class, or a component always renders them, such as the cells of an `os-table`. Content the product puts inside a package element keeps the product's styles. A paragraph in a panel body or a link in a table cell is such content. It inherits the package font and colour. No margin, list, link or focus-ring rule reaches it. A link the package should style carries the component's class, as in `<a class="os-banner-link" href="/review">Review</a>` inside `os-banner-action`.

- A product whose CSS uses cascade layers declares the order once, before any stylesheet loads, as in `@layer theme, base, os, components, utilities;`. The package's layers all sit under `os`.
- Dark mode follows `color-scheme`. Set `data-scheme="dark"` on `<html>`, or keep the product's own rule, such as `:root.dark { color-scheme: dark; }`.
- fonts.css is optional. It references its woff2 files by relative URL, so keep them beside it.
- Icons come from the sprite, as in `<svg class="os-icon" aria-hidden="true"><use href="/static/os/icons.svg#bell"></use></svg>`.
- os.js runs under `script-src 'self'`. It has no inline script and writes no `style` attribute.
- os.js listens on `document`. Markup that htmx swaps in later works with no init call.
- os.js also watches `document` for added elements, to show pushed toasts. It does not watch attributes, text or removals.

## Dialog

```html
<button
  type="button"
  class="os-button"
  data-variant="default"
  data-size="md"
  commandfor="delete-dialog"
  command="show-modal"
  aria-haspopup="dialog"
>
  Delete project
</button>
<dialog
  id="delete-dialog"
  class="os-dialog-popup"
  closedby="any"
  aria-labelledby="delete-dialog-title"
  aria-describedby="delete-dialog-text"
>
  <h2 class="os-dialog-title" id="delete-dialog-title">Delete project?</h2>
  <p class="os-dialog-text" id="delete-dialog-text">This removes the project and its history.</p>
  <div class="os-dialog-actions">
    <button
      type="button"
      class="os-button"
      data-variant="default"
      data-size="md"
      commandfor="delete-dialog"
      command="close"
    >
      Cancel
    </button>
    <button
      type="button"
      class="os-button"
      data-variant="destructive"
      data-size="md"
      commandfor="delete-dialog"
      command="close"
    >
      Delete
    </button>
  </div>
</dialog>
```

- `command="show-modal"` opens the dialog. The browser makes the rest of the page inert.
- `command="close"` closes it. Escape closes it too.
- `closedby="any"` closes it on a click outside.
- Focus returns to the trigger on close.
- os.js keeps Tab and Shift+Tab inside the open dialog.
- The gates run the same keyboard steps on this markup and on the React `Dialog`.

## Sheet

```html
<button
  type="button"
  class="os-button"
  data-variant="default"
  data-size="md"
  commandfor="run-sheet"
  command="show-modal"
  aria-haspopup="dialog"
>
  Run details
</button>
<dialog
  id="run-sheet"
  class="os-sheet-popup"
  data-size="md"
  closedby="any"
  aria-labelledby="run-sheet-title"
>
  <div class="os-sheet-head">
    <h2 class="os-sheet-title" id="run-sheet-title">Run details</h2>
    <button
      type="button"
      class="os-icon-button"
      data-size="md"
      aria-label="Close"
      aria-describedby="run-sheet-close-tip"
      commandfor="run-sheet"
      command="close"
    >
      <svg class="os-icon" aria-hidden="true"><use href="/static/os/icons.svg#close"></use></svg>
    </button>
    <div id="run-sheet-close-tip" class="os-tooltip-popup" popover="manual" role="tooltip">
      Close
    </div>
  </div>
  <div class="os-sheet-body" tabindex="-1" autofocus>
    <p>Runner linux-x64. Started 2 min ago.</p>
  </div>
  <div class="os-sheet-foot">
    <button
      type="button"
      class="os-button"
      data-variant="primary"
      data-size="md"
      commandfor="run-sheet"
      command="close"
    >
      Rerun
    </button>
  </div>
</dialog>
```

- A sheet is a dialog docked to the end edge. It opens, closes and traps Tab as the dialog does.
- `data-size` is `sm`, `md` or `lg`, which is 360, 480 or 640 px. A sheet is never wider than the window less 32 px.
- The head and the foot stay put. The body scrolls. The foot is optional.
- A click on the dimmed page closes it, because of `closedby="any"`.
- It slides in from the end edge, and from the left in a right-to-left page. Reduced motion turns the slide off.
- Keep `tabindex="-1" autofocus` on the body. Focus then starts in the sheet and not on the close button, so its tooltip does not open with the sheet.
- Put the close tooltip inside the dialog. The rest of the page is inert while the sheet is open.

## App shell

```html
<div class="os-app-shell" data-sidebar="">
  <div class="os-app-shell-body">
    <div class="os-app-shell-side" id="app-side">
      <nav class="os-sidebar" aria-label="Sections">…</nav>
    </div>
    <main class="os-app-shell-main">
      <header class="os-top-bar" data-variant="pane">
        <div class="os-top-bar-inner">
          <div class="os-top-bar-start">
            <button
              type="button"
              class="os-icon-button"
              data-size="md"
              aria-label="Toggle sidebar"
              aria-controls="app-side"
              data-nav-toggle=""
            >
              <svg class="os-icon" aria-hidden="true">
                <use href="/static/os/icons.svg#panel-left"></use>
              </svg>
            </button>
          </div>
        </div>
      </header>
    </main>
  </div>
</div>
```

- Below 1024px wide the sidebar is a drawer. On a phone it waits off the canvas and the pane is the whole window. On a tablet the sidebar is the rail, and the drawer opens over it.
- The toggle names the sidebar region with `aria-controls`. Below 1024px wide a press on it opens the drawer. Then os.js sets `aria-expanded` and makes the top bar and the pane inert. Focus moves to the current link.
- Tab stays in the drawer. Escape, a tap on the scrim and a link in the drawer close it, and focus returns to the toggle.
- Wider, os.js leaves the toggle to the page, which may fold the sidebar to its rail with `data-rail`.
- `data-phone-nav="bar"` on the shell makes the sidebar's first group a bottom tab bar on a phone, and no drawer opens there. The toggle, marked with `data-nav-toggle`, is not shown below 640px wide.
- Opened from the keyboard the drawer shows at once. A pointer close slides it out and then fades the rail in, and Escape closes it at once. Reduced motion drops the slide. The closing scrim takes no pointer, so a press during the exit reaches the control under it.
- `data-rail` on the sidebar fixes the rail and `data-full` the full sidebar. With neither, the width decides. The sidebar is the rail from 640 to 1023px wide. Give each link a glyph, its label in `os-sidebar-text`, and a tooltip through `aria-describedby`. The tooltip shows only while the rail does.
- On a phone the header keeps the current page of the breadcrumb alone. A button with a glyph in the end slot shows the glyph alone. A search field there folds to its glyph and opens across the bar with focus.

## Top bar note

```html
<header class="os-top-bar" data-variant="pane">
  <div class="os-top-bar-inner">
    <div class="os-top-bar-start">…</div>
    <div class="os-top-bar-end">
      <span class="os-top-bar-note">Waiting on the provider, next attempt in 40 seconds</span>
      <button type="button" class="os-icon-button" data-size="md" aria-label="More">…</button>
    </div>
  </div>
</header>
```

- `os-top-bar-note` is a status text at the start of `os-top-bar-end`. It takes only the room the start and the buttons leave, aligned to the end edge.
- When the room runs short the note is cut with an ellipsis, down to nothing, before the start shrinks. The buttons keep their size and stay inside the bar.
- In React it is the `note` prop of `TopBar`.

## Menu

```html
<button
  type="button"
  id="run-menu-trigger"
  class="os-button"
  data-variant="default"
  data-size="md"
  popovertarget="run-menu"
  aria-haspopup="menu"
  aria-expanded="false"
>
  Run actions
</button>
<div
  id="run-menu"
  class="os-menu-popup"
  popover
  role="menu"
  tabindex="-1"
  aria-labelledby="run-menu-trigger"
>
  <div class="os-menu-item" role="menuitem" tabindex="-1" data-tone="default" aria-keyshortcuts="R">
    <svg class="os-icon" aria-hidden="true"><use href="/static/os/icons.svg#play"></use></svg>
    <span class="os-menu-label">Rerun</span>
    <span class="os-menu-shortcut" aria-hidden="true"
      ><kbd class="os-kbd" data-variant="auto">R</kbd></span
    >
  </div>
  <div class="os-menu-separator" role="separator" aria-orientation="horizontal"></div>
  <div role="group" aria-labelledby="run-menu-move">
    <div class="os-menu-heading" id="run-menu-move" aria-hidden="true">Move to</div>
    <div
      class="os-menu-item"
      role="menuitem"
      tabindex="-1"
      data-tone="default"
      aria-disabled="true"
    >
      <span class="os-menu-label">Publish</span>
    </div>
  </div>
  <div class="os-menu-item" role="menuitem" tabindex="-1" data-tone="danger">
    <span class="os-menu-label">Delete run</span>
  </div>
</div>
```

- `popovertarget` opens the menu under its trigger. CSS anchor positioning places it. It flips above when the space below runs out, and lines up with the trigger's end when the space to the right runs out. In a corner of the window it does both, so it stays inside the window and clear of its trigger.
- A click outside closes it. Escape closes it and returns focus to the trigger.
- os.js moves focus to the first item on Enter, Space or ArrowDown, and to the last item on ArrowUp.
- Arrow keys, Home and End move between items and wrap at the ends. Disabled items take focus but do nothing.
- Enter, Space or a click runs an item, closes the menu and returns focus to the trigger. Tab does the same without running anything.
- os.js keeps `aria-expanded` on the trigger in step with the menu.
- An item can be any element with `role="menuitem"`, such as a `div` with `hx-post` or an `a` with `href`.
- A submenu is a second `popover` with `role="menu"` and `data-submenu`. Its item carries `aria-haspopup="menu"`, `aria-expanded` and `aria-controls` naming it. ArrowRight, Enter, Space or hover opens it on the item beside it. ArrowLeft or Escape closes it and returns focus to the item.
- A checkbox or radio item uses `role="menuitemcheckbox"` or `"menuitemradio"` with `aria-checked`, and keeps the menu open. A radio item clears the others in its `role="group"`.
- A letter moves focus to the next item whose label starts with the letters typed in the last half second.
- A sidebar group heading is a `button` with `aria-expanded` and `aria-controls` naming its list. os.js flips both and hides the list.

### On a phone

Below 640px wide a menu, its submenus, a popover panel and a dialog rise as bottom sheets over a scrim. The CSS does the layout. os.js does the rest.

- A tap on the scrim closes the top sheet only. A submenu sheet closes and the menu under it stays, with focus on the item that opened the submenu. The tap never clicks the page under the scrim.
- Escape closes the top sheet only, and focus returns to what opened it.
- Tab wraps inside a popover panel. In a menu, Tab closes the menu and focus returns to its button.
- Hover neither opens nor closes a submenu. A tap or ArrowRight opens it.

## Search select

```html
<span class="os-search-select">
  <button
    type="button"
    id="repo-trigger"
    class="os-button os-search-select-trigger"
    data-variant="quiet"
    data-size="md"
    popovertarget="repo-popup"
    role="combobox"
    aria-haspopup="dialog"
    aria-expanded="false"
    aria-controls="repo-popup"
    aria-label="Repository"
  >
    <span class="os-search-select-value">example-org/shop-web</span>
    <svg class="os-icon os-search-select-chevron" aria-hidden="true">
      <use href="/static/os/icons.svg#chevron-down"></use>
    </svg>
  </button>
  <div
    id="repo-popup"
    class="os-search-select-popup"
    popover
    role="dialog"
    aria-label="Repository"
    tabindex="-1"
  >
    <div class="os-search-select-search">
      <input
        class="os-input"
        data-size="sm"
        type="text"
        role="combobox"
        aria-expanded="true"
        aria-haspopup="listbox"
        aria-autocomplete="list"
        aria-controls="repo-list"
        aria-label="Find a repository"
        placeholder="Find a repository"
        autocomplete="off"
      />
    </div>
    <div
      id="repo-list"
      class="os-search-select-list"
      role="listbox"
      aria-label="Repository"
      tabindex="-1"
    >
      <button
        type="button"
        tabindex="-1"
        role="option"
        class="os-search-select-item"
        aria-selected="true"
      >
        <span class="os-search-select-tick" aria-hidden="true">
          <svg class="os-icon" aria-hidden="true"><use href="/static/os/icons.svg#tick"></use></svg>
        </span>
        <span class="os-search-select-label">example-org/shop-web</span>
      </button>
      <button
        type="button"
        tabindex="-1"
        role="option"
        class="os-search-select-item"
        aria-selected="false"
      >
        <span class="os-search-select-tick" aria-hidden="true"></span>
        <span class="os-search-select-label">example-org/docs</span>
        <span class="os-search-select-note">Read-only</span>
      </button>
    </div>
    <div class="os-search-select-status" role="status" aria-live="polite">
      Showing 2 of 65. Type to narrow.
    </div>
    <div class="os-search-select-foot">
      <a class="os-button" data-variant="quiet" data-size="sm" href="/repositories"
        >Manage repositories</a
      >
    </div>
  </div>
</span>
```

- `popovertarget` opens the list under its button. CSS anchor positioning places it, as for a menu. It is as wide as the button and at least 280px, and stops at 400px. A click outside closes it.
- A row is a `button` or an `a` of the product's own, with `role="option"` and `tabindex="-1"`. `aria-selected="true"` marks the current choice and shows its tick. Give each row an `os-search-select-tick`, empty on the rows that are not chosen, so the labels share a left edge. A row with `aria-disabled="true"` shows greyed, takes the highlight and does nothing.
- The product chooses what a row does, such as a link, a form post or an `hx-post`. After the click os.js closes the list and returns focus to the button. It never changes `aria-selected` or the text of the button. The product does both.
- The part does not filter and does not fetch. Wire the search field to the product's own request, such as `hx-get` on `input`, and swap the rows. A swap may replace the rows, the list, or all the popup content with the search field. os.js watches the popup while it is open. It moves the highlight to the first enabled new row. If the swap removed the search field, it puts focus back in the new one.
- The highlight is `data-highlighted` on a row. os.js sets `aria-activedescendant` on the search input, or on the list when there is no search field. It gives a row with no `id` one. Opening highlights the chosen row, or none.
- Leave out `os-search-select-search` for a short list. Focus then goes to the list, which holds `aria-activedescendant`. A product shows the search field from about 8 rows.
- On open, focus goes to the search field at 640px wide and wider. Below that nothing takes focus, so the keyboard of a phone does not rise.
- ArrowDown and ArrowUp move the highlight and wrap at the ends. With nothing highlighted ArrowUp lands on the last row. Home and End jump to the first and the last row. The pointer highlights the row it is over.
- Enter clicks the highlighted row. With no highlight, or on a disabled row, it does nothing. Escape closes the list and returns focus to the button. Tab out of the list closes it and leaves focus where Tab put it. Shift+Tab from the search field, or the list with no field, closes it and returns focus to the button, also inside `details`.
- ArrowDown and ArrowUp on the button open the list.
- `os-search-select-status` is a line under the list, such as a count. `os-search-select-empty` says that nothing matches. Put it in the popup, with no rows, when the product finds none. A line with no content is not shown. `aria-busy="true"` on the list dims the rows while the product fetches.
- `os-search-select-foot` holds one action under a hairline.
- The list scrolls from 320px high. The trigger is an `os-button` in its quiet look. Its `aria-expanded` keeps the fill of a hovered button. A long choice ends in an ellipsis, so put the root in a box that has a width.

### On a phone

Below 640px wide the popup is the menu's bottom sheet over a scrim, with a grabber, at most 62dvh high. Rows and the search field are 44px high and the field's text is 16px. While the search field has focus the sheet grows to var(--os-sheet-gap) from the top, so the list stays above an on-screen keyboard. With no row in the list, the empty and status lines sit right under the search field. A tap on the scrim closes the sheet, puts focus back on the button, and never clicks the page under it.

## Tabs

```html
<div class="os-tabs">
  <div class="os-tabs-list" role="tablist" aria-label="Run details">
    <button
      type="button"
      class="os-tabs-tab"
      role="tab"
      id="tab-overview"
      aria-controls="panel-overview"
      aria-selected="true"
    >
      Overview
    </button>
    <button
      type="button"
      class="os-tabs-tab"
      role="tab"
      id="tab-logs"
      aria-controls="panel-logs"
      aria-selected="false"
      tabindex="-1"
    >
      Logs
    </button>
  </div>
  <div
    class="os-tabs-panel"
    role="tabpanel"
    id="panel-overview"
    aria-labelledby="tab-overview"
    tabindex="0"
  >
    Overview
  </div>
  <div
    class="os-tabs-panel"
    role="tabpanel"
    id="panel-logs"
    aria-labelledby="tab-logs"
    tabindex="0"
    hidden
  >
    Logs
  </div>
</div>
```

- Write the first tab selected, with `aria-selected="true"`. Give every other tab `tabindex="-1"` and its panel `hidden`.
- A disabled tab takes `aria-disabled="true"`, not `disabled`. It stays reachable by arrow keys, as in the React tabs, and cannot be selected.
- A click selects a tab. The script sets `aria-selected`, the roving `tabindex` and the panel's `hidden`.
- Arrow Left and Right, Home and End move focus and wrap. They do not select.
- Enter and Space select the focused tab, because a tab is a button.
- Tabs and panels are separate elements, so the list can sit in a panel head and the panels below it.

### Segmented radios

```html
<div class="os-tabs" data-variant="segmented" role="radiogroup" aria-label="Start from">
  <div class="os-tabs-list">
    <label class="os-tabs-tab"
      ><input type="radio" name="starts" value="hand" checked />By hand</label
    >
    <label class="os-tabs-tab"
      ><input type="radio" name="starts" value="saved" />From a saved task</label
    >
    <label class="os-tabs-tab"
      ><input type="radio" name="starts" value="schedule" />On a schedule</label
    >
  </div>
</div>
```

- A form can use the segmented well as a set of radios. Each tab is a label with its radio as the first child, and the checked one draws the thumb.
- There is no script. The browser moves the checked radio on a click and on the arrow keys, and the form submits it by `name`.
- The radio covers its label and is invisible, and the label draws the focus ring. Use the segmented variant only, and leave out `role="tablist"` and `aria-selected`.

## List and detail

```html
<div class="os-list-detail" data-open>
  <section class="os-list-detail-list" aria-label="Runs">
    <div class="os-list" role="list" aria-label="Runs">
      <!-- the product's own rows -->
    </div>
  </section>
  <section class="os-list-detail-detail" aria-label="Run">
    <div class="os-list-detail-head">
      <div class="os-list-detail-back">
        <a class="os-button" data-variant="quiet" data-size="sm" href="/runs">Back</a>
      </div>
      <span class="os-text" data-weight="head">Partial refund on checkout orders</span>
    </div>
    <div class="os-list-detail-body" tabindex="0"><!-- the product's own detail --></div>
    <div class="os-list-detail-foot">
      <button type="button" class="os-button" data-size="sm">Mark as handled</button>
    </div>
  </section>
</div>
```

- The root takes the height of its parent. Put it in a box with a height, as the page's main region. The list column and the body each scroll on their own, and the page does not.
- `data-open` says an item is chosen. Without it the detail holds the placeholder, in an `os-list-detail-placeholder` element, in place of the head, body and foot.
- `data-empty` is for a view with nothing to list. Leave out the list column and keep the detail, with the placeholder, at full width.
- The body scrolls, so it takes `tabindex="0"` and a keyboard can scroll it.
- Leave out `os-list-detail-foot` for no foot bar. Leave out `os-list-detail-back` for no back control. The part shows the back control below 900px wide and hides it from 900px. The control inside it is the product's own, a link or a button.
- Below 900px wide the view is one column. With `data-open` the detail shows and the list is hidden. Without it the list shows at full width and the detail is hidden. A product that picks an item sets or removes `data-open` itself.
- The list column is 380px wide. A stylesheet of the product sets another width with `--os-list-detail-list` on the root, such as `--os-list-detail-list: 320px`. Write no inline `style`.
- The detail is a size container, so its content can use `@container` queries.
- The part draws no rows and no detail content, and adds no padding to either column. Put the product's own content in the list, the body, the head and the foot.

## Tile grid selection

```html
<div
  class="os-tile-grid"
  role="grid"
  aria-multiselectable="true"
  aria-label="Files"
  data-selectable=""
>
  <div class="os-tile-row" role="row">
    <div class="os-tile" role="gridcell" tabindex="0" aria-selected="true" data-selected="">
      <div class="os-tile-frame">…</div>
      <div class="os-tile-label">
        <span class="os-tile-text"
          ><span class="os-tile-name">Brief</span
          ><span class="os-tile-meta">v1 · 1h ago</span></span
        ><span class="os-tile-actions"
          ><button
            class="os-icon-button"
            type="button"
            tabindex="-1"
            aria-label="Actions for Brief"
          >
            …
          </button></span
        >
      </div>
    </div>
    <div class="os-tile" role="gridcell" tabindex="-1" aria-selected="false">…</div>
  </div>
</div>
```

- `data-selectable` and `role="grid"` on the grid, one `os-tile-row` with `role="row"` inside it, and `role="gridcell"` on each tile turn on the selection. The row wraps with the grid's columns. Write one tile with `tabindex="0"`, the selected one or else the first, and the rest with `-1`.
- A click selects one tile, Cmd or Ctrl adds or drops one, Shift selects the range from the last tile picked.
- Left and Right step in reading order. Up and Down move one row in the columns the grid shows at its width, to the nearest tile on a short row. Home and End go to the ends. The selection follows focus, Shift extends it, and Cmd or Ctrl moves focus alone.
- Space toggles the focused tile, Cmd or Ctrl A selects every tile, and Escape clears them.
- Typing a name moves to the next tile whose `os-tile-name` text starts with it and selects that tile alone. Keys typed within 700 ms extend the word, and one letter typed again cycles through the tiles that start with it. Write `data-text-value` on a tile whose name is not plain text, and it is used instead. Space joins a word once it has started, and Escape, an arrow, Home, End or a press ends it.
- os.js keeps `aria-selected`, `data-selected` and the roving `tabindex` in step.
- Enter or a double click sends a bubbling `os-activate` event from the tile. Listen for it on the page to open the item.
- A press on a button or link inside a tile is its own, and leaves the selection alone.
- The tiles are one tab stop, so write `tabindex="-1"` on a tile's actions button. The button stays for the pointer. Put the same items in a context menu on the tile, which opens on a right-click, Shift+F10 and the ContextMenu key.

### Groups of tiles

```html
<div class="os-tile-groups" data-selectable="">
  <div class="os-group-header">…Today…</div>
  <div
    class="os-tile-grid"
    role="grid"
    aria-multiselectable="true"
    aria-label="Today"
    data-selectable=""
  >
    <div class="os-tile-row" role="row">…</div>
  </div>
  <div class="os-group-header">…Earlier…</div>
  <div
    class="os-tile-grid"
    role="grid"
    aria-multiselectable="true"
    aria-label="Earlier"
    data-selectable=""
  >
    <div class="os-tile-row" role="row">…</div>
  </div>
</div>
```

- The grids inside an `os-tile-groups` marked `data-selectable` are one selection with one tab stop. Write `tabindex="0"` on one tile across all of them.
- The arrows cross between the grids. Down from a group's last row goes to the nearest column of the next group's first row, and Up mirrors it. Left and Right step on in reading order.
- A Shift range, select all, Home and End span every group.

## Toast

```html
<button
  type="button"
  class="os-button"
  data-variant="default"
  data-size="md"
  popovertarget="notes"
  popovertargetaction="show"
>
  Save
</button>
<section
  id="notes"
  class="os-toast-viewport"
  popover="manual"
  aria-label="Notifications"
  data-timeout="5000"
>
  <div class="os-toast" role="status" data-tone="ok">
    <svg class="os-icon" aria-hidden="true" data-glyph="status-ok">
      <use href="/static/os/icons.svg#status-ok"></use>
    </svg>
    <p class="os-toast-text">Run queued</p>
    <button type="button" class="os-toast-action">Undo</button>
    <button type="button" class="os-toast-close" aria-label="Dismiss Run queued">
      <svg class="os-icon" aria-hidden="true" data-glyph="close">
        <use href="/static/os/icons.svg#close"></use>
      </svg>
    </button>
  </div>
</section>
```

- The viewport is a manual popover. It shows in the bottom right corner and stacks its toasts. Write the oldest toast first.
- `data-tone` is `ok`, `info`, `warn` or `bad`. The glyph shape differs per tone, so the tone reads without colour.
- Each toast has `role="status"`, so a screen reader announces it politely.
- Name each close button after its toast, as in `Dismiss Run queued`. The action is optional.
- Any element with `popovertarget` and `popovertargetaction="show"` shows the stack. Showing it again restores closed toasts.
- `data-timeout` is the time in milliseconds. Each toast gets the whole time from when its stack opens or it arrives. Zero or no value means no timer.
- The timer pauses while the pointer or focus is inside the stack. It resumes with the time that was left.
- The close button and the action dismiss their toast. Escape dismisses the toast that holds focus.
- When a toast with keyboard focus closes, focus moves to the toast written before it, or else the one after. The timer stays paused.
- The last toast to close hides the stack. If focus was inside it, focus returns to the element that had it when the stack opened.

### A toast the server pushes

Give the stack `data-autoshow`. It then shows by itself when a toast arrives in it, whether the toast is in the page at load or swapped in later. No script call is needed. A toast that closes in such a stack is removed, so it does not come back.

The page holds an empty stack. Each response that has something to say returns a new stack with the same id. With htmx, `hx-swap-oob="true"` replaces the stack the page holds, and with it the previous toast.

```html
<section
  id="notes"
  class="os-toast-viewport"
  popover="manual"
  aria-label="Notifications"
  data-timeout="5000"
  data-autoshow
  hx-swap-oob="true"
>
  <div class="os-toast" role="status" data-tone="ok">
    <svg class="os-icon" aria-hidden="true" data-glyph="status-ok">
      <use href="/static/os/icons.svg#status-ok"></use>
    </svg>
    <p class="os-toast-text">Settings saved</p>
    <button type="button" class="os-toast-close" aria-label="Dismiss Settings saved">
      <svg class="os-icon" aria-hidden="true" data-glyph="close">
        <use href="/static/os/icons.svg#close"></use>
      </svg>
    </button>
  </div>
</section>
```

A toast with an action carries its own request. The action closes its toast, and htmx sends the request as for any button. The toast keeps its whole time. Focus or the pointer inside it pauses the time.

```html
<div class="os-toast" role="status" data-tone="info">
  <svg class="os-icon" aria-hidden="true" data-glyph="circle-dot">
    <use href="/static/os/icons.svg#circle-dot"></use>
  </svg>
  <p class="os-toast-text">Request declined</p>
  <button type="button" class="os-toast-action" hx-post="/requests/42/undo">Undo</button>
  <button type="button" class="os-toast-close" aria-label="Dismiss Request declined">
    <svg class="os-icon" aria-hidden="true" data-glyph="close">
      <use href="/static/os/icons.svg#close"></use>
    </svg>
  </button>
</div>
```

- To keep earlier toasts, add the new toast to the stack instead, as in `hx-swap-oob="beforeend:#notes"` on the toast. It gets its own whole time.
- A toast added to a stack that is already open, pushed or not, gets its own whole time.
- Replacing a toast with a new element of the same id shows the new one for the whole time.

## Busy button

```html
<button
  type="button"
  class="os-button"
  data-variant="primary"
  data-size="md"
  aria-busy="true"
  aria-disabled="true"
>
  Save<svg class="os-icon os-button-glyph" aria-hidden="true" data-glyph="status-run">
    <use href="/static/os/icons.svg#status-run"></use>
  </svg>
</button>
```

- A busy button keeps its variant's fill, border, text colour and size. Hover and press change nothing, and the cursor is `progress`.
- Write `aria-busy="true" aria-disabled="true"` and no `disabled`, so a person who pressed it keeps focus. The page must ignore presses itself.
- Write the glyph as the last child, after the label.
- With a leading icon the glyph takes that icon's place and the label stays. Without one the glyph sits over the label, whose ink turns transparent and whose accessible name stays.
- The glyph turns. Reduced motion shows it still.

## Icon button

```html
<button
  type="button"
  class="os-icon-button"
  data-size="md"
  aria-label="Rerun"
  aria-describedby="rerun-tip"
>
  <svg class="os-icon" aria-hidden="true"><use href="/static/os/icons.svg#play"></use></svg>
</button>
<div id="rerun-tip" class="os-tooltip-popup" popover="manual" role="tooltip">Rerun</div>
```

- `aria-label` names the button. The tooltip shows the same text, so the glyph always has a visible label.
- Never set `title`. The browser would show its own slow tooltip beside ours.
- Give every tooltip its own id and put it next to its button, or inside the dialog that holds the button.
- A button with `disabled` takes no hover or focus, so it needs no tooltip.
- To say why a button is unavailable, keep `aria-label` as the name, write `aria-disabled="true"` and no `disabled`, and put the reason in the tooltip. The button still takes focus, the tooltip shows on hover and focus, and `aria-describedby` gives the reason as its description. The name is not repeated.
- The React `IconButton` renders the same tooltip and has no prop to turn it off. Its `description` prop is that reason, and it keeps the label as the name.

### Busy

```html
<button
  type="button"
  class="os-icon-button"
  data-size="md"
  data-variant="accent"
  data-round=""
  aria-label="Send"
  aria-busy="true"
  aria-disabled="true"
>
  <svg class="os-icon" aria-hidden="true"><use href="/static/os/icons.svg#arrow-up"></use></svg>
  <svg class="os-icon os-icon-button-glyph" aria-hidden="true" data-glyph="status-run">
    <use href="/static/os/icons.svg#status-run"></use>
  </svg>
</button>
```

- Write `aria-busy="true" aria-disabled="true"` and no `disabled`, so a person who pressed it keeps focus. The page must ignore presses itself.
- Write the turning glyph as the last child. The button's own glyph stays in the markup and is hidden while busy, and the name and tooltip stay.
- The button keeps its variant's fill, colour, size and round form. Hover and press change nothing, and the cursor is `progress`.
- The glyph turns. Reduced motion shows it still.

## Tooltip

```html
<button
  type="button"
  class="os-button"
  data-variant="default"
  data-size="md"
  aria-describedby="rerun-text-tip"
>
  Rerun
</button>
<div id="rerun-text-tip" class="os-tooltip-popup" popover="manual" role="tooltip">
  Run again with the same inputs
</div>
```

- os.js shows the tooltip when the pointer rests on the control for 400 ms, and at once on keyboard focus.
- Under a coarse pointer, `(pointer: coarse)`, hover shows nothing, since a finger has no hover. Keyboard focus still shows the tooltip.
- It hides when both the pointer and focus have left the control, and on Escape.
- A tooltip sits above its control and flips below when the space above runs out.
- Keep the text short and plain. Rich content belongs in a dialog.
- Use a tooltip on a button with text only to explain it. An icon button already has one.

## Popup exits

os.js runs one exit for Menu, submenu, Popover, SearchSelect, Tooltip, Dialog and Sheet, in [behaviour/exit.ts](../src/behaviour/exit.ts). The [Motion](design-language.md#motion) section of the design language gives the tokens.

os.js plays the entrance of a Menu, submenu, context menu, Popover, SearchSelect and Tooltip too, in the same file. Their CSS declares no transition. WebKit replays a CSS entrance on a popover with `position-try-fallbacks` just after its first open, and shows every later open with none. So the entrance runs as a script animation on the CSS's tokens, from the closed pose the CSS names. [popup-entrance-once.test.mjs](../test/popup-entrance-once.test.mjs) holds it in Chrome, Firefox and WebKit.

- A close caused by a pointer press fades the popup where it rests. So does the pointer leaving a Tooltip or a submenu.
- A dialog, a sheet and a phone sheet fade their scrim with it.
- A key, or a close from the product's script outside a pointer press, makes the popup leave at once.
- Under an ancestor with `transform`, `filter`, `contain` or `container-type`, the popup leaves at once.
- Under reduced motion it fades and does not move.
- [popup-exit.test.mjs](../test/popup-exit.test.mjs) and [popup-exit-more.test.mjs](../test/popup-exit-more.test.mjs) hold this in Chrome, Firefox and WebKit.

## Browser floor

Plain-HTML overlays need Chrome 135, Firefox 147 or Safari 26.2. Invoker commands and anchor positioning arrived in those versions. Outside-click close needs Safari 27.3. The gates test Chrome only. The Firefox and Safari versions come from documentation, not from tests here. `make test-engines` runs the motion tests, popup entrances and exits included, in Firefox and Playwright's WebKit. In plain HTML os.js plays a popup's entrance as well as its exit, because WebKit replays a CSS entrance on a popover with `position-try-fallbacks`. Real Safari is not tested. React rendering has no floor.

## Unsolved

- A toast whose time ends while others stay closes without its exit motion. The last toasts to close play it.
- Screen reader announcement of a stack swapped in whole is untested. Some readers skip a live region that arrives with its content already in it.
- A toast stack does not queue past a limit. React holds back toasts beyond five. The plain-HTML stack shows every toast it contains.
- A swap while a popup is open is untested.
- In WebKit a Menu or Popover reopened during its exit opens with no entrance.
- A popup near a screen edge does not shift to stay on screen. A menu clipped at the left edge in the prototype.
- There is no select-like popup. Use the native `<select>`.
- A submenu flips to the other side near the window edge through CSS alone. It has no hover grace area, so a pointer crossing from the item to the submenu can close it on the way.
- An icon button's tooltip repeats its `aria-label` through `aria-describedby`. A screen reader may say the name twice. A tooltip with a reason does not repeat it.
