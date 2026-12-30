# @cofob/design-system-css

Framework-independent design tokens, styles, and optional DOM controllers for
cofob sites. The package has no runtime dependencies and does not access
browser globals while it is imported, so its JavaScript entry is safe during
SSR.

## Install and styles

```sh
npm install @cofob/design-system-css
```

The packages are on npm in the scope `@cofob2`. GitHub Packages has the same versions in the scope of the repository
owner, and needs a login.

Import the complete precompiled stylesheet once at the application boundary:

```js
import "@cofob/design-system-css/index.css";
```

Granular precompiled entries are available as `tokens.css`, `fonts.css`,
`base.css`, and `components.css`. `shiki.css` is not part of `index.css`. PostCSS applications can instead import
`@cofob/design-system-css/postcss`; process it with `postcss-import`,
`postcss-custom-media`, `postcss-nesting`, and Autoprefixer. The package does
not include a generated utility layer.

All stable custom properties use `--cf-*`, and public component classes use
`.cf-*`. Semantic color tokens such as `--cf-color-canvas`,
`--cf-color-text`, and `--cf-color-accent` should be preferred over palette
primitives.

## CDN

A page without a bundler can load the files from `design.cofob.dev`. Put an exact version in place of
`VERSION`; its files do not change. `latest`, a major version, and a minor version redirect to the
newest matching version. `index.min.js` contains all controllers.

```html
<link rel="stylesheet" href="https://design.cofob.dev/cdn/css/VERSION/index.css" />
<script type="module">
  import { initDesignSystem } from "https://design.cofob.dev/cdn/css/VERSION/index.min.js";

  initDesignSystem();
</script>
```

## Themes

The contract stores `light | dark | system` in `localStorage` under `cf-theme`,
sets the resolved `light | dark` value on `html[data-theme]`, and records the
preference on `html[data-theme-preference]`. Include the synchronous script in
the document head before styles to avoid a theme flash:

```js
import { getThemeScript } from "@cofob/design-system-css";

const inlineCode = getThemeScript();
```

Then create a controller after mount. Subscriptions fire immediately and
return an unsubscribe function:

```js
import { createThemeController } from "@cofob/design-system-css";

const theme = createThemeController({ root: document.documentElement });
const unsubscribe = theme.subscribe(({ preference, resolvedTheme }) => {
  console.log(preference, resolvedTheme);
});
theme.setPreference("dark");
```

Without JavaScript, the tokens follow `prefers-color-scheme`. Explicit
`data-theme="light"` and `data-theme="dark"` always win.

`cf-only-light` and `cf-only-dark` show an element in one theme only, for example two videos of an interface. Put them
on a wrapper without other `cf-*` classes. The hidden element is not available to assistive technology. For images, use
the `darkImage` of ResponsiveImage.

```html
<div class="cf-only-light">Recording with light colors</div>
<div class="cf-only-dark">Recording with dark colors</div>
```

## Density

`data-density="comfortable | compact | dense"` sets the size of text, controls, gaps, and radii. Set it on
`<html>` for the page, or on any element for its content. The inner value wins, and the default is
`comfortable`. In React and Svelte, each component with a size has a `density` property.

- `compact` is for admin panels: 14px text and 32px controls.
- `dense` is for editors with many controls: 13px text and 24px controls. On a touch screen its controls and
  rows are as high as in `compact`.

Each step gives new values to the same tokens. Change a step after the import, without a cascade layer:

```css
[data-density="compact"] {
  --cf-control-height-md: 1.875rem;
}
```

`:root, [data-density]` changes all steps, and `:root:not([data-density]), [data-density="comfortable"]`
changes the default. A value on `:root` alone does not reach an element with its own `data-density`. Use the
tokens in your own CSS, and your layout follows the density. Do not write `[data-density] .my-class`: with nested
values, the inner one does not always win.

## Controllers

Controllers are optional progressive enhancement for native markup:

- `createDialogController(dialog)` enhances modal `<dialog>` elements and
  `[data-cf-dialog-trigger]` / `[data-cf-dialog-close]` controls.
- `createPopoverController(popover)` uses the platform Popover API and
  `[data-cf-popover-trigger]`. If that API is unavailable, the controller uses
  `data-cf-fallback-open="true"`, handles outside click and Escape, and returns
  focus. This is the supported older-browser fallback; it does not provide
  top-layer positioning or collision avoidance.
- `createMenuController`, `createTabsController`, and
  `createAccordionController` add arrow/Home/End navigation. Menus also add
  typeahead.
- `createNavbarController(navbar)` enhances the native `details` disclosure in
  `[data-cf-navbar]` with synchronized `data-state`, outside-click and Escape
  dismissal, link closing, and responsive breakpoint reset. Use
  `data-collapse-at="mobile|tablet|never"`,
  `data-menu-variant="floating|flush"`, and
  `data-surface="solid|translucent"` to select the shared presentation.
- `createTooltipController` tethers content to its trigger, opens after a one-second hover or
  immediately on focus/click, and supports click pinning, outside-click dismissal, and Escape. The pointer
  can move onto the tooltip without closing it.
- `createToastController(viewport)` creates safe text-only notification DOM. A hovered or focused toast does
  not expire. Use `duration: 0` or `Infinity` for a persistent toast. `initDesignSystem()` already creates one
  controller for each `[data-cf-toast-viewport]`; reach it with `getToastController(viewport?)`.
- `createCopyController(root)` enhances `[data-cf-copy-button]` controls. It copies only the
  nearest `[data-cf-copy-source]`, so terminal output can remain in the same visual block without
  entering the clipboard.
- `initDesignSystem(root)` discovers all `data-cf-*` hooks beneath a document,
  element, or shadow root and returns a single cleanup handle. You can call it again for the same or new
  elements: a controller that runs already is shared, and stops after the last `destroy()`. The options are
  `theme` (`storageKey`, `defaultPreference`; the first call for a document sets them) and `copyResetAfter`.
- `.cf-skip-link` moves the focus to its target without a change of the URL. A button with
  `data-loading="true"` and `aria-disabled="true"` ignores clicks and keeps the focus.

Escape closes one surface at a time, from the top: a menu or popover inside a dialog closes before the dialog.

Every controller exposes `destroy()`, which also restores the ARIA attributes that the controller changed. Stateful controllers additionally expose
imperative state methods; their public TypeScript declarations are included in
the package.

## Animated sticker preference

`setAnimatedStickersEnabled(false)` unloads animated WebM stickers and emoji and preserves the choice in
`localStorage` under `cf-animated-stickers`. Controllers restore it on the next page load before
assigning any video `src`. Use `AnimatedStickerToggle` in React/Svelte or
`createAnimatedStickerToggleController()` for native HTML. Vector animations retain their trusted
inline SVG first frame; video-based animations use an optimized WebP first frame.

## Captcha presentation

The `.cf-captcha` class contract exposes `idle`, `verifying`, `success`, and
`error` through `data-state`, plus the native `disabled` attribute. It is
presentation-only and deliberately ships no verification controller or
business logic. The motion contract was informed by the public
[Cap widget](https://github.com/tiagozip/cap), licensed Apache-2.0; see
`LICENSES/CAP-REFERENCE.md` for attribution and scope.

## Code presentation

Use `.cf-code-block` for source code with an optional language toolbar and copy action. Use
`.cf-terminal-code-block` for transcripts: every `.cf-terminal-code-block__entry` owns one command
source and optional output, allowing each command to be copied independently. Native renderers can
pass command text through `tokenizeBashCommand()` and map non-plain tokens to `.cf-syntax-token`
elements with the returned `data-token` value. The tokenizer preserves the original text exactly.

Terminal output accepts ANSI SGR sequences automatically. `tokenizeTerminalOutput()` converts
standard and bright colors, the xterm 256-color palette, 24-bit RGB, intensity, italic, underline,
inverse, conceal, strikethrough, and overline state into safe portable tokens. Use
`terminalColorToCss()` for the token color custom properties when rendering native HTML. OSC 8
HTTP, HTTPS, and mail links are returned as sanitized `href` values; render them with
`.cf-terminal-output__link`, `target="_blank"`, and `rel="noopener noreferrer"`. Other terminal
screen controls are consumed without being emulated. Output remains separate from
`[data-cf-copy-source]`, so a command copy never includes captured output or escape sequences.

The `--cf-syntax-*` tokens hold the colors of source code. For the CSS variables theme of Shiki or Astro,
import `@cofob/design-system-css/shiki.css`. It sets the `--shiki-*` and `--astro-code-*` variables.

## Tables

Wrap `.cf-table` in a labelled, keyboard-focusable `.cf-table-container` to provide responsive
horizontal scrolling. Tables have an explicit semantic surface in both themes and support alternating rows through `data-striped="true"`.
Column headers use the dark `data-header-tone="strong"` presentation by default; choose `muted` for
a quieter surface. Set `--cf-table-min-width` on the container when the content needs a wider
responsive threshold, and `--cf-table-max-height` to scroll the rows below a sticky header. Add
`data-numeric` to `th` and `td` cells with numbers, and `data-vertical-align="middle"` to a table with buttons or fields.

`data-cf-table-sort` on the table lets each `data-cf-table-sort-button` in a header sort the rows in the
page. Set `data-sort-type="number"` or `"date"` on the button, and `data-sort-value` on a cell whose text is
not the value. `data-cf-table-selection` connects row checkboxes with a checkbox for all rows.

`getPagination()` calculates the page links of `.cf-pagination` for a server or a build script.

## Accessibility

The stylesheet preserves visible focus, reduced-motion preferences, semantic
contrast in both themes, and forced-colors borders. Controllers complement
native semantics; they do not replace required labels, accessible names,
heading structure, or correct roles in application markup.

Manrope is bundled locally and remains licensed under the SIL Open Font
License 1.1; see `LICENSES/OFL-1.1.txt`.
