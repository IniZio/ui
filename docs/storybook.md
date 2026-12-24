# Storybook

This package's Storybook follows one Storybook standard. This page records how this project applies it.

| Topic       | Choice                                                                                                    |
| ----------- | --------------------------------------------------------------------------------------------------------- |
| Live        | <https://inizio.github.io/ui/>. CI deploys it from `main` after the checks pass.                          |
| Run locally | `make storybook` serves on port 6006.                                                                     |
| Workflow    | Design first. The designer builds the component and its stories and opens the PR. A developer reviews it. |
| Config      | [`main.ts`](../.storybook/main.ts) and [`preview.tsx`](../.storybook/preview.tsx)                         |
| Stories     | Next to their components, plus MDX pages in [`src/storybook`](../src/storybook).                          |
| Version     | Storybook 10.6.8 with `@storybook/react-vite`.                                                            |

## Build setup

- **Builder.** Vite. The package also builds with Vite, so Storybook reuses [`vite.config.ts`](../vite.config.ts), including the class-name function.
- **Node.** 24. It is set in [`package.json`](../package.json) engines and in CI. Storybook 10 needs 20.16+, 22.19+ or 24+.
- **Tokens.** [`tokens.css`](../src/styles/tokens.css). Product knobs come from the files in [`fixtures/themes`](../fixtures/themes).
- **Fonts.** [`preview.tsx`](../.storybook/preview.tsx) loads the package's fonts stylesheet, so `make storybook` builds the package first. `@fontsource` packages load the faces the moor fixture theme names.

## Add-ons

| Add-on                             | Status                                   |
| ---------------------------------- | ---------------------------------------- |
| `@storybook/addon-docs` (autodocs) | On                                       |
| `@storybook/addon-a11y`            | On, global `a11y.test: "todo"`           |
| Comments add-on                    | Off, out of scope for now                |
| `@storybook/addon-designs`         | Off, the project does not use Figma      |
| `storybook-addon-pseudo-states`    | On, shows hover and focus in AllVariants |
| `msw-storybook-addon`              | Off                                      |
| `@storybook/addon-vitest`          | Off                                      |
| `@storybook/addon-links`           | Off                                      |

## Sidebar

| Group                          | Contains                                                      | How the title is set |
| ------------------------------ | ------------------------------------------------------------- | -------------------- |
| `Introduction/*`               | Overview, the landing page                                    | MDX `<Meta title>`   |
| `Foundations/*`                | Colors, Typography, Spacing, Radius, Elevation, Motion, Icons | MDX `<Meta title>`   |
| `Base Components/<Category>/*` | Every component                                               | explicit `title`     |
| `Screens/*`                    | Full product screens composed from the components             | explicit `title`     |

The Overview lists every component with a story. [`registry.ts`](../src/storybook/registry.ts) reads the story files for the names and groups, and each component's JSDoc for its line. A page whose `component` is a demo sets `parameters.docs.description.component` instead. Nothing on the list is typed by hand.

Base Components are grouped by category. The categories are Forms, Feedback, Overlays, Navigation and Data Display. The system has no product knowledge, so it has no `Components` or `Legacy` group. `Screens` holds synthetic product screens that judge the look as a whole. `make screens` writes a PNG of each in every theme and scheme to `.local-shots/screens`.

### Folder to sidebar group

| Folder                   | Sidebar group                    |
| ------------------------ | -------------------------------- |
| `src/components/Button/` | `Base Components/Forms`          |
| `src/components/Dialog/` | `Base Components/Overlays`       |
| `src/components/Icon/`   | `Base Components/Data Display`   |
| `src/storybook/`         | `Introduction` and `Foundations` |

## Status tags

`non-ds` is defined in [`main.ts`](../.storybook/main.ts). No component carries it, because every component here is part of the design system.

## Global setup

[`preview.tsx`](../.storybook/preview.tsx) imports [`base.css`](../src/styles/base.css), [`index.css`](../src/styles/index.css) and the fixture themes. A story renders as in a product built only from the package. It adds no providers.

Two toolbar globals set attributes on the document element.

| Global | Values                                          | Attribute                         |
| ------ | ----------------------------------------------- | --------------------------------- |
| Theme  | default, review, host, moor, authgear, workflow | `data-theme`, removed for default |
| Scheme | light, dark                                     | `data-scheme`                     |

[`look.ts`](../.storybook/look.ts) also sets them from the toolbar's events, because an MDX page runs no decorator.

There are no languages and no breakpoints.

## Docs pages

Docs pages take the package's look and follow Theme and Scheme.

- [`docs.tsx`](../.storybook/docs.tsx) wraps each page. It builds Storybook's own theme from the `--os-*` tokens, so the props tables and story frames match.
- [`docs.css`](../.storybook/docs.css) sets the type of the prose.
- `remark-gfm` in [`main.ts`](../.storybook/main.ts) turns on markdown tables in MDX. They render as the package's Table.
- Storybook's prose styles sit outside every layer and beat the package's. Put package components used in MDX inside `Unstyled` or an element with `sb-unstyled`.
- [`preview-head.html`](../.storybook/preview-head.html) declares the layer order before any stylesheet loads.

## Writing a story

1. Put `<Component>.stories.tsx` next to the component.
2. Set `title` to `Base Components/<Category>/<Name>`.
3. Give the component a one-line JSDoc summary and every prop a one-line JSDoc.
4. Write `Default` with controls and `AllVariants` with controls disabled. `AllVariants` shows every variant, size and state.
5. Show hover and focus with `parameters.pseudo`, not with real interaction.
6. Fix accessibility violations, or set `parameters.a11y.test: "todo"` and file a ticket.
7. Run `make lint` and `make storybook-build`.

## For AI agents

- **Design source.** The [design language](design-language.md) for the look, the [charter](charter.md) for structure.
- **Safe to edit when adding a component or story.** The `src/components` and `src/storybook` folders.
- **Ask a dev first.** The `.storybook` and `.github` folders, and the Vite config.
- **Before opening a PR,** run `make ci`.
- **Project notes for agents.** Component CSS reads semantic tokens only. Stylelint rejects colour literals and `--k-*` reads.

## History

- 2026-12-08. Set up on the Storybook standard.
- 2026-12-23. The Overview became a landing page, and docs pages took the package's look.
