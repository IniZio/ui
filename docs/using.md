# Using the package

The [README](../README.md) covers install and first use. This page holds the rules a product meets after that. For markup without React, see [Plain HTML](plain-html.md).

## Which stylesheets to load

| File       | Holds                                                                                                        | Load it when                                                              |
| ---------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| os.css     | The components, and the `--os-*` tokens on `:root`.                                                          | Always.                                                                   |
| base.css   | A reset, and the page's font, colour, background, selection colour, links and focus ring, for every element. | The product is built only from the package.                               |
| fonts.css  | Inter, Geist Mono and Newsreader. One variable file each, latin subset, under the SIL Open Font License.     | The product does not load these faces itself. Without them, system fonts. |
| tokens.css | The `--os-*` tokens for light and dark, in `:root` rules only.                                               | A page needs tokens and no components, such as a sandboxed iframe.        |

## Beside the product's own styles

Load os.css without base.css. It styles package elements and leaves the product's body font, buttons and links as they are.

That holds inside a package element too. A paragraph, list, link or button that the product passes into a panel, table cell, dialog or sheet inherits the package font and colour. It keeps the product's margins, markers, link colour and focus ring.

### Layer order

Every package rule sits in one cascade layer, `os`, split as `os.base, os.tokens, os.components`. Product CSS outside any layer wins over it without `!important`.

A product with layers of its own declares the order in the first line of its entry stylesheet. The package goes above the product's base and below its utilities. For Tailwind 4:

```css
@layer theme, base, os, components, utilities;
```

Without that line the order follows import order, and a base rule such as `button { border: 0 }` can reach a package button.

### Names

The `--os-*` prefix belongs to the package. A product that declares its own `--os-*` property collides with a token. Read the tokens, and change them through `--k-*` knobs. [`public-api.lock`](../public-api.lock) lists every public class and token.

Gaps and padding in product layout read `--os-space-1` to `--os-space-8`. They are 4, 8, 12, 16, 20, 24, 32 and 40px.

## Dark mode

The tokens use `light-dark()`, which follows `color-scheme`. Either of these switches it:

- `data-scheme="light"` or `"dark"` on `<html>`.
- The product's own rule, such as `:root.dark { color-scheme: dark; }`.

With neither, a page without base.css stays light. A page with base.css follows the system setting.

A `<meta name="color-scheme">` tag alone is not enough. A bundler that lowers `light-dark()`, as Vite 8 does at its default settings, sees only CSS, so the page stays light.

## Theme

The README shows [a theme block](../README.md#theme-knobs). The [design language](design-language.md#knobs) lists every knob and its default, and explains [the four choices](design-language.md#themes) most themes make.

A component takes its font from the tokens, not from the element around it. To change the font, set `--k-font-text`.

## Bundle size

A bundler drops every component the product does not import. An entry that imports only `Button` comes to about 7 kB gzip, nearly all of it the icon table, and holds no Base UI code. Only the stylesheets and os.js are marked as side effects.

Base UI is a peer dependency so that a product that already ships it does not get a second copy.

## className

Every component whose root is one element takes `className` and puts it after its own class. Use it to place the component with margin, width or a grid area. To change how the component looks, set a knob or see [Extending](extending.md).

Other props, such as `id`, `data-*` and `ref`, also reach the root, with these exceptions.

| Component                                     | `className` goes to                         | Other props go to                             |
| --------------------------------------------- | ------------------------------------------- | --------------------------------------------- |
| `Select`, `Checkbox`, `Switch`                | the wrapper                                 | the native control                            |
| `ListItem`                                    | the list item                               | the row, which is a link, a button or a `div` |
| `Menu`                                        | the popup, to place it, such as a max width | not taken                                     |
| `MenuGroup`, `MenuRadioGroup`                 | the group element                           | not taken                                     |
| `Dialog`, `Sheet`, `Tooltip`, `ToastProvider` | not taken, and TypeScript rejects it        | not taken                                     |

[`class-name.test.mjs`](../test/class-name.test.mjs) checks this for every export.

## Focus the page heading after navigation

A client-side router should move focus to the new page's heading. `PageHead` renders its title as an `h1` with `tabindex="-1"`, so code can focus it and the Tab key skips it. Pass `titleRef` to reach it.

```tsx
const title = useRef<HTMLHeadingElement>(null);
useEffect(() => title.current?.focus(), [pathname]);

<PageHead title="Runs" titleRef={title} />;
```

A plain HTML page sets `tabindex="-1"` on the `h1` and calls `focus()` on it.

## Reduced motion and numerals

Under `prefers-reduced-motion` the fades stay and every movement goes. That covers the press scale, the slide or growth of an overlay, the sheet slide and the toast rise. The status spinner and the skeleton shimmer stop too. No package rule changes motion outside its own elements.

Tables, meters and the pager count use tabular numerals. Other text keeps the font's own figures.
