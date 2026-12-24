# @iniz/ui

React components and one stylesheet, for building product screens that look alike without writing a colour, a font size or a border. The same stylesheet works on plain HTML, so a server-rendered product gets the same components.

See them running in the [Storybook](https://inizio.github.io/ui/). Its first page lists every component and switches the themes.

## Install

The package is not on npm. Each [GitHub release](https://github.com/IniZio/ui/releases) attaches a tarball, which installs without a token.

```sh
pnpm add https://github.com/IniZio/ui/releases/download/v0.1.4/iniz-ui-0.1.4.tgz @base-ui/react react react-dom
```

React 19, React DOM 19 and `@base-ui/react` 1.8 or newer are peer dependencies.

The Storybook shows `main`, which is ahead of the last release. If the release lacks a component you need, install the build of a commit on `main`. Replace `COMMIT` with its short hash.

```sh
pnpm add https://pkg.pr.new/IniZio/ui/@iniz/ui@COMMIT
```

## Use it

### React

Load the stylesheets once, in the app's entry file.

```tsx
import '@iniz/ui/fonts.css';
import '@iniz/ui/base.css';
import '@iniz/ui/os.css';
```

The components are in os.css. The other two are optional. The fonts are Inter, Geist Mono and Newsreader. The base file resets the page and styles its text and links, so leave it out of an app that has its own styles. Such an app may also need [one line of layer order](docs/using.md#beside-the-products-own-styles), for example with Tailwind.

Then import components by name.

```tsx
import { Button, PageHead } from '@iniz/ui';

export function Runs() {
  return <PageHead title="Runs" actions={<Button variant="primary">New run</Button>} />;
}
```

### Plain HTML

Copy base.css, os.css and os.js from the package's `dist/` to your own server and write the `os-*` classes yourself.

```html
<link rel="stylesheet" href="/static/os/base.css" />
<link rel="stylesheet" href="/static/os/os.css" />
<script src="/static/os/os.js" defer></script>

<button class="os-button" type="button" data-variant="primary" data-size="md">New run</button>
```

os.js runs the menus, dialogs, tabs and other parts that need a script. [Plain HTML](docs/plain-html.md) has the markup for each and the browser versions they need.

### Theme knobs

A product sets its look with `--k-*` properties, called knobs. This block changes the accent, the tint of the greys and the text face. Load it after os.css.

```css
@layer os.tokens {
  :root {
    --k-accent-hue: 160;
    --k-hue: 160;
    --k-font-text: 'IBM Plex Sans', system-ui, sans-serif;
  }
}
```

Other knobs set the primary button colour, the title face, row density and corner radius. The [knob table](docs/design-language.md#knobs) lists them all with their defaults.

Dark mode follows `color-scheme` and needs no second block. Set `data-scheme="dark"` on `<html>`, or keep the rule your product already has, such as `:root.dark { color-scheme: dark; }`.

## Read next

[Using the package](docs/using.md) covers existing styles, dark mode, `className` and focus after navigation. When a component does not fit, [Extending](docs/extending.md) shows how to override, compose or copy one. [Data table](docs/data-table.md) covers rows on a server, groups, selection and editing.

The [design language](docs/design-language.md) gives the sizes, colours, type and motion, with every token. [Interaction details](docs/interaction-details.md) gives the keyboard, focus and touch rules and their sources. The [charter](docs/charter.md) records what the system is for and each decision behind it.

## Work on this repository

You need Node 24.15 or newer and pnpm.

```sh
make setup
make storybook
```

Storybook opens on port 6006. [Development](docs/development.md) lists the other commands and explains how the source becomes the package. [Adding a component](docs/adding-a-component.md) starts from a scaffold.

The code is under the [MIT licence](LICENSE). The fonts and most icons have their own, in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
