# Plain HTML

A plain-HTML product uses the same stylesheet as a React product. It writes the `os-*` markup itself, for example from Go templates. Overlays use the browser's own dialog and popover. One small script covers what the browser lacks.

## Load the package

The package exports four files for plain HTML. They are os.css, fonts.css, icons.svg and os.js. Copy them from `dist/` and serve them from the product's own origin.

```html
<link rel="stylesheet" href="/static/os/fonts.css" />
<link rel="stylesheet" href="/static/os/os.css" />
<script src="/static/os/os.js" defer></script>
```

- fonts.css is optional. It references its woff2 files by relative URL, so keep them beside it.
- Icons come from the sprite, as in `<svg class="os-icon" aria-hidden="true"><use href="/static/os/icons.svg#bell"></use></svg>`.
- os.js runs under `script-src 'self'`. It has no inline script and writes no `style` attribute.
- os.js listens on `document`. Markup that htmx swaps in later works with no init call.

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
- `data-timeout` is the time in milliseconds. One timer runs for the whole stack. Zero or no value means no timer.
- The timer pauses while the pointer or focus is inside the stack. It resumes with the time that was left.
- The close button and the action dismiss their toast. Escape dismisses the toast that holds focus.
- The last toast to close hides the stack. If focus was inside it, focus returns to the element that had it when the stack opened.

## Browser floor

Plain-HTML overlays need Chrome 135, Firefox 147 or Safari 26.2. Invoker commands and anchor positioning arrived in those versions. Outside-click close needs Safari 27.3. The gates test Chrome only. The Firefox and Safari versions come from documentation, not from tests here. React rendering has no floor.

## Unsolved

- A toast the server pushes into the page needs show-on-insert. The script does not do that yet. After an htmx swap, nothing calls `showPopover()` on the new stack, so it stays hidden.
- Toasts in one stack share one timer. A toast added to a stack that is already open does not restart it.
- A toast stack does not queue past a limit. React holds back toasts beyond five. The plain-HTML stack shows every toast it contains.
- A swap while a popup is open is untested.
- A popup near a screen edge does not shift to stay on screen. A menu clipped at the left edge in the prototype.
- There is no select-like popup. Use the native `<select>`.
- On the React side, the Base UI tooltip has no `role="tooltip"`. The non-modal Base UI menu fails the axe `aria-hidden-focus` rule.
