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

- `popovertarget` opens the menu under its trigger. CSS anchor positioning places it. It flips when the space below runs out.
- A click outside closes it. Escape closes it and returns focus to the trigger.
- os.js moves focus to the first item on Enter, Space or ArrowDown, and to the last item on ArrowUp.
- Arrow keys, Home and End move between items and wrap at the ends. Disabled items take focus but do nothing.
- Enter, Space or a click runs an item, closes the menu and returns focus to the trigger. Tab does the same without running anything.
- os.js keeps `aria-expanded` on the trigger in step with the menu.
- An item can be any element with `role="menuitem"`, such as a `div` with `hx-post` or an `a` with `href`.

## Tooltip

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

- os.js shows the tooltip when the pointer rests on the control for 400 ms, and at once on keyboard focus.
- It hides when both the pointer and focus have left the control, and on Escape.
- A tooltip sits above its control and flips below when the space above runs out.
- Keep the text short and plain. Rich content belongs in a dialog.

## Browser floor

Plain-HTML overlays need Chrome 135, Firefox 147 or Safari 26.2. Invoker commands and anchor positioning arrived in those versions. Outside-click close needs Safari 27.3. The gates test Chrome only. The Firefox and Safari versions come from documentation, not from tests here. React rendering has no floor.

## Unsolved

- A toast the server pushes into the page needs show-on-insert. The script does not do that yet.
- A swap while a popup is open is untested.
- A popup near a screen edge does not shift to stay on screen. A menu clipped at the left edge in the prototype.
- There is no select-like popup. Use the native `<select>`.
- A menu has no submenus, checkbox or radio items, or typeahead.
- An IconButton sets `title` to its label. Inside a Tooltip the browser can also show its own tooltip. React rendering has the same problem.
