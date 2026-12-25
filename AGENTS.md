# cofob Design System — agent guide

These instructions apply to the entire repository. A more deeply nested `AGENTS.md`, if one is added later,
may refine them for its own directory.

## Project intent

This repository is the portable design system for cofob.dev sites. It is an npm-workspaces monorepo with a
shared CSS/controller foundation, React and Svelte adapters, example projects, and an Astro showroom. Native packages
for Windows, Apple platforms, Android, and gpui are next to them.

The design is minimal, and so are the site and the documentation. Titles are literal. Do not add slogans, labels above
headings, decorative icons, or sections that a reader does not need. See `docs/DESIGN_LANGUAGE.md`.

The original site in `../cofob.dev` is a read-only visual and content reference. Never edit it while working in
this repository.

## Toolchain and workspace

- Use Node.js 24.11 or newer and npm workspaces. Do not introduce another package manager.
- Install reproducibly with `npm ci`; keep `package-lock.json` in sync with package manifests.
- Search with `rg` or `rg --files` before broader filesystem commands.
- Preserve unrelated user changes. The worktree may legitimately be dirty.
- Use `apply_patch` for deliberate source edits. Formatting tools may perform mechanical rewrites.

## Architecture and package boundaries

### `@cofob/design-system-css`

- Owns semantic `--cf-*` tokens, themes, cascade layers, public `.cf-*` classes, PostCSS sources, compiled CSS,
  portable data contracts, and vanilla ESM controllers.
- Browser globals must only be accessed inside functions or lifecycle work. Importing any public module in SSR
  must not touch `window`, `document`, `HTMLElement`, storage, or media queries.
- Controllers must return deterministic cleanup through `destroy()` and restore focus/ARIA state where relevant.
- Prefer native browser primitives such as `dialog`, popover, `details`, form controls, and semantic landmarks.

### `@cofob/design-system-react`

- Renders the shared CSS class and data-state contract; it must not ship a second styling implementation.
- Static components remain SSR/RSC-friendly. Add `"use client"` only to modules that genuinely require client
  state, effects, context, or browser interaction.
- Forward native attributes, `className`, `style`, and refs where the underlying element supports them.
- Stateful components support controlled and uncontrolled forms (`value`/`defaultValue`, `open`/`defaultOpen`)
  and report user changes through callbacks.

### `@cofob/design-system-svelte`

- Targets Svelte 5 and SvelteKit SSR, using runes and snippets rather than legacy slots.
- Renders the same semantic classes, data states, accessible names, and interaction outcomes as React and HTML.
- Bindable state and callbacks must remain predictable and must not initialize browser-only code during SSR.
- Forward native element attributes plus `class` and `style` through the component root.

### Consumer CSS

- React and Svelte packages never inject CSS automatically. Consumers explicitly import the full or granular CSS
  entry they need.
- Do not introduce utility CSS generators, CSS-in-JS, framework-specific style copies, or hard-coded theme colors.
- Use semantic tokens for color, spacing, type, radii, shadows, z-index, and motion.

### Native packages

- `packages/design-system-windows` (WinUI 3), `design-system-apple` (SwiftUI for macOS and iOS),
  `design-system-android` (Jetpack Compose), and `design-system-gpui` (Rust) are private npm workspaces only for their
  versions. npm does not build, test, or publish them. They are not published yet. Each README has the commands for
  builds, tests, and stored pictures.
- Windows, Apple, and Android have the styles `cofob`, which looks like the web, and `system`, which uses the
  controls of the platform. gpui has only `cofob`.
- Colors, sizes, and fonts come from the CSS tokens. After a change of a token, run `npm run tokens:native`. Do not
  edit the generated files.
- `apps/showroom/src/data/native/<platform>.json` has the state of each component: `done` with the name in the
  package (`api`) or the control of the platform (`system`), `planned`, or `none` with a `reason`. A `note` says a
  difference that a user must know.
- Each package has a gallery with one page for each component. The showroom reads the code of its examples from
  there, see `apps/showroom/src/native/`. Give an example the title from `src/examples/<Component>/examples.json` if
  it shows the same.
- The API in the native tabs and in the llms files comes from the public declarations and their comments, see
  `apps/showroom/src/native/api.ts`. The `api` in the state file is the name of a public declaration.
- The rules for native apps are in `apps/showroom/src/llms/native/`. If a text in `component-usage.json` is only true for
  the web, write the text for the native packages in its key `native`.
- The gallery is also the showroom app with the documentation. `npm run docs:native` writes its texts to `docs.json`,
  which is not in Git. The format is in `tools/native-docs/`. Do not write texts of the documentation in an app.
- `npm run check:native` checks the tokens, the state files, that every component that is done has an example and an API,
  and that the native llms files have no words for the web.
- Git keeps every stored picture forever. Store pictures once at the end of the work, dark only for a component with
  colors of its own, and stay below about 15 MB for each platform. Take them only in the environment that the README
  names.
- The jobs are in `.github/workflows/native.yml` and run only if a native package or the tokens change.

## Public component work

When adding or changing a public component:

1. Implement or update the shared CSS contract first.
2. Keep HTML/controller, React, and Svelte behavior and visible fixtures equivalent.
3. Export public runtime APIs and types from the appropriate package entrypoints.
4. Add the component to `apps/showroom/src/data/components.json`.
5. Run `npm run docs:api`, which reads the props from the adapter sources, and describe new parameters in
   `apps/showroom/src/data/component-contracts.ts`.
6. `/previews/<component>/`, which no page links to, shows the first example. Only if a test needs other states, add
   equivalent fixtures to `NativePreview.astro`, `ReactComponentPreview.tsx`, and `SvelteComponentPreview.svelte`.
7. Add usage examples in `apps/showroom/src/examples/<Component>/`: `examples.json` with the order and titles, and
   `<id>.html`, `<id>.tsx`, and `<id>.svelte` for each example. The component page renders these files and shows
   their code. Together they must use every parameter; add an example for each different use of the component.
8. Add the component to the state files of the native platforms as `planned`, or as `none` with a reason.
9. Cover behavior, accessibility, package exports, and visual changes at the appropriate test layer.

Composition should be idiomatic: React uses `children`/React nodes, Svelte uses snippets, and HTML uses semantic
children and data attributes. Router-specific imports do not belong in portable components.

## Accessibility and interaction

- Preserve WCAG 2.2 AA contrast in light and dark themes.
- Every interactive state must be reachable and understandable by keyboard and assistive technology.
- Keep focus visible, return focus after transient surfaces close, and maintain logical focus order.
- Respect `prefers-reduced-motion` and forced-colors. Motion must explain state without being required to perceive
  it.
- Keep accessible names, descriptions, ARIA relationships, live-region behavior, and disabled semantics aligned
  across all adapters.
- Menus and tabs retain arrow/Home/End/typeahead behavior. Dialog, popover, tooltip, toast, and accordion behavior
  must match their documented platform/controller contracts.

## Theme contract

- Theme preference is `light | dark | system`, stored under `cf-theme` unless explicitly configured otherwise.
- The resolved theme is reflected through `data-theme` on `<html>`.
- Keep the synchronous before-paint script and runtime provider in agreement to avoid theme flashes.
- Do not read storage or system preference during module evaluation. Storage denial must fail safely.

## Showroom and documentation

- The showroom is a static Astro application and simultaneously demonstrates Native, React, and Svelte.
- English is the documentation language unless the user explicitly requests another language for a page.
- Keep component navigation, completeness checks, detail pages, and previews driven by the shared manifest.
- Each component page must contain live React, Svelte, and HTML examples plus complete parameter documentation.
- Examples should use identical content and states across adapters so visual differences indicate a real regression.
- `llms.txt`, `llms-full.txt`, `llms-<framework>.txt`, and `llms/**/*.md` are generated by
  `apps/showroom/integrations/llms-txt.mjs` from the same data as the pages. Only the rules and the start pages
  are written by hand, in `apps/showroom/src/llms/`.
- Complete pages are in `apps/showroom/src/templates/`, the only source for `/templates/` and the llms files.
  `tests/e2e/templates.spec.ts` runs their code.
- Say when to use a component, and when another one fits better, in `apps/showroom/src/data/component-usage.json`.
  Say what a color token is for in `token-usage.json`.
- `/native/` has the setup of the native packages, from `apps/showroom/src/native/setup.ts`, and
  `/native/components/` has the state of the components. The llms files of the native packages use the same data.
- Do not remove visual snapshot baselines merely to make tests pass; inspect the change and update snapshots only
  when the new rendering is intentional.

## Required checks

Use the smallest relevant checks while iterating, then run broader validation before handing off meaningful work.

```sh
npm run format:check
npm run lint
npm run check:manifest
npm run check:docs
npm run check:public-api
npm run check:native
npm run check:examples
npm run typecheck
npm run build
npm run test:unit
npm run test:e2e
npm run test:a11y
npm run test:visual
npm run test:examples
npm run check:packages
```

- Root `build`, `typecheck`, and `test:unit` run workspaces in parallel through `scripts/run-workspaces.mjs`.
  Declare every workspace that a build reads in its `package.json`, because the build order comes from there.
- Playwright uses the dev server locally and the static build in CI. To reproduce CI, run `npm run build:site` and
  then `PLAYWRIGHT_SERVER=preview npm run test:e2e`. Tests must pass on both servers.
- Visual tests run in the Playwright container on a Linux host with Docker, locally and in CI. Run
  `npm run build:site` before `npm run test:visual`. To accept intentional changes, add `-- --update-snapshots`.
- `check:examples` and `test:examples` read the built packages. Run `npm run build` before them.
- Write one Playwright test per route instead of one test that loops over all routes, so that CI can shard them.
- Interaction changes require targeted Playwright keyboard tests for Native, React, and Svelte.
- Layout, theme, or component rendering changes require desktop/mobile and light/dark visual review.
- Package changes require `publint`, type-export validation, and archive-content checks through
  `npm run check:packages`.
- Documentation/manifest work must keep `scripts/check-component-manifest.mjs`,
  `scripts/check-component-docs.mjs`, and `scripts/check-public-api.mjs` green.

## Releases and deployment

- The CSS, React, Svelte, Asciinema Player, Markdown, and Editor packages are a fixed Changesets group and must be versioned
  together. The assets and stickers packages are versioned independently.
- Add a changeset for publishable user-facing changes; do not edit package versions by hand.
- The native packages have a version each. `npm run version-packages` writes it from `package.json` into the files of the
  build tools, and `npm run check:native` compares them. The release workflow publishes and tags none of them. Keep
  `private` in their `package.json`, `privatePackages.tag` in `.changeset/config.json`, and `publish = false` in
  `Cargo.toml`. See `docs/OPERATIONS.md`.
- The release workflow publishes every package to GitHub Packages under the `@cofob` scope and, through
  `scripts/publish-npm.mjs`, to the public npm registry under the `@cofob2` scope with the same versions. Source
  workspaces keep the `@cofob` scope; see `docs/OPERATIONS.md` for npm trusted publishing.
- The showroom deploys to Cloudflare Pages project `cofob-design-system`; `main` is production and pull requests
  use branch previews.
- Do not unpublish or change a published npm version: `design.cofob.dev/cdn/` serves every version from npm. See
  `docs/OPERATIONS.md`.
- The media files of the stickers package are in R2 at `https://sticks.cfb.wtf` and not in Git. Upload new files before a
  release, and never delete old ones. See `docs/OPERATIONS.md`.
- Never print or commit access tokens, Telegram credentials and sessions, Wrangler credentials, package registry credentials, or environment files.
- External deploys, domain changes, releases, and repository writes require explicit user authorization.

## Git hygiene

- Source, licenses, documentation, public assets, package manifests, lockfiles, tests, and intentional Playwright
  snapshots belong in version control.
- Generated output and local state do not: `dist`, `build`, `.astro`, `.svelte-kit`, `.vite`, `.wrangler`, coverage,
  reports, caches, logs, `*.tsbuildinfo`, package archives, and environment files.
- Do not disable commit signing. If a normal signed commit fails because the SSH agent is unavailable, retry with
  `probe-ssh git air-commit ...` as described by the global agent instructions.
- Never use destructive git commands to discard user work. Do not stage, commit, push, or publish unless the user
  requests that action.

## Licensing

Repository code and original documentation use the root project license. Preserve third-party notices, Manrope's
OFL attribution, and the Cap reference notice. Do not copy third-party implementation code when only visual or
behavioral reference is authorized.
