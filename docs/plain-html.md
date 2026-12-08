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

## Browser floor

Plain-HTML overlays need Chrome 135, Firefox 147 or Safari 26.2. Invoker commands and anchor positioning arrived in those versions. Outside-click close needs Safari 27.3. The gates test Chrome only. The Firefox and Safari versions come from documentation, not from tests here. React rendering has no floor.

## Unsolved

- A toast the server pushes into the page needs show-on-insert. The script does not do that yet.
- A swap while a popup is open is untested.
- A popup near a screen edge does not shift to stay on screen. A menu clipped at the left edge in the prototype.
- There is no select-like popup. Use the native `<select>`.
- On the React side, the Base UI tooltip has no `role="tooltip"`. The non-modal Base UI menu fails the axe `aria-hidden-focus` rule.
