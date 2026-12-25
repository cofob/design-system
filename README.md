# cofob Design System

HTML, React, and Svelte components with one stylesheet, for cofob.dev sites. Documentation: [design.cofob.dev](https://design.cofob.dev).

## Install

```sh
npm install @cofob2/design-system-css                       # HTML
npm install @cofob2/design-system-react lucide-react        # and React
npm install @cofob2/design-system-svelte @lucide/svelte     # and Svelte
```

Import the stylesheet once. The React and Svelte packages do not include it.

```tsx
import "@cofob2/design-system-css/index.css";
import { Button } from "@cofob2/design-system-react";

export const Save = () => <Button>Save</Button>;
```

[Installation](https://design.cofob.dev/installation/) has the steps for HTML, React, SvelteKit, and static pages. [Examples](https://design.cofob.dev/examples/) shows five complete projects. Their code is in [examples](examples/README.md).

## Packages

| Package                                                                     | Content                                              |
| --------------------------------------------------------------------------- | ---------------------------------------------------- |
| [`design-system-css`](packages/design-system-css)                           | Tokens, themes, styles, and scripts for HTML         |
| [`design-system-react`](packages/design-system-react)                       | React 18.3 and 19 components                         |
| [`design-system-svelte`](packages/design-system-svelte)                     | Svelte 5 components                                  |
| [`design-system-asciinema-player`](packages/design-system-asciinema-player) | Asciinema Player for HTML, React, and Svelte         |
| [`design-system-markdown`](packages/design-system-markdown)                 | Markdown renderer for HTML, React, and Svelte        |
| [`design-system-editor`](packages/design-system-editor)                     | Rich text editor for HTML, React, and Svelte         |
| [`design-system-stickers`](packages/design-system-stickers)                 | Telegram stickers and emoji                          |
| [`design-system-assets`](packages/design-system-assets)                     | Converter from Telegram `.tgs` files to WebM and SVG |

Native packages, which are not published yet:

| Package                                                   | Content                             |
| --------------------------------------------------------- | ----------------------------------- |
| [`design-system-windows`](packages/design-system-windows) | WinUI 3                             |
| [`design-system-apple`](packages/design-system-apple)     | SwiftUI for macOS, iOS, and iPadOS  |
| [`design-system-android`](packages/design-system-android) | Jetpack Compose                     |
| [`design-system-gpui`](packages/design-system-gpui)       | Rust, for Windows, macOS, and Linux |

[Native platforms](https://design.cofob.dev/native/) has the setup and the state of the components.

npm has the packages under `@cofob2`. GitHub Packages has the same versions under `@cofob` and needs a token with `read:packages`. This repository uses the `@cofob` names.

## Development

You need Node.js 24.11 or newer. The `.tgs` converter also needs FFmpeg with `libvpx-vp9`.

```sh
npm ci
npm run build
npm run dev
```

| Command                                   | Checks                                                     |
| ----------------------------------------- | ---------------------------------------------------------- |
| `npm run check`                           | Types, builds, unit tests, documentation, and packages     |
| `npm run lint` and `npm run format:check` | Code style                                                 |
| `npm run check:examples`                  | Component examples                                         |
| `npm run check:native`                    | Tokens, states, and examples of the native packages        |
| `npm run test:e2e`                        | Behavior and accessibility in the browser                  |
| `npm run test:examples`                   | The projects in `examples`                                 |
| `npm run test:visual`                     | Screenshots. Needs Linux, Docker, and `npm run build:site` |

After you change a prop, a class, or a `data-*` attribute, run `npm run docs:api`. It updates the parameter tables from the source. Describe new parameters in `apps/showroom/src/data/component-contracts.ts`.

The examples on the component pages are the files in `apps/showroom/src/examples`. `npm run check:examples` fails if a parameter has no example.

More: [design language](docs/DESIGN_LANGUAGE.md), [migration of cofob.dev](docs/MIGRATION.md), [releases and deployment](docs/OPERATIONS.md).

## License

Original work is covered by the repository [cofob.dev License](LICENSE). Manrope and other third-party dependencies retain their own licenses; package notices are shipped with the relevant artifacts.
