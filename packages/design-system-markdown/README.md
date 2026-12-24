# @cofob/design-system-markdown

Markdown renderer for HTML, React, and Svelte 5.20 or later. It supports CommonMark and the GitHub extensions: tables, task lists,
strikethrough, autolinks, and footnotes. The output uses the components of the cofob design system.

## Install

```sh
npm install @cofob/design-system-css @cofob/design-system-markdown
```

Import the styles in this order:

```js
import "@cofob/design-system-css/index.css";
import "@cofob/design-system-markdown/styles.css";
```

## HTML

`renderMarkdown()` returns a string. `initDesignSystem()` starts the copy buttons.

```js
import { renderMarkdown } from "@cofob/design-system-markdown";

const html = renderMarkdown("Read the **guide**.", { externalLinks: "new-tab" });
```

`createMarkdownController()` renders into an element. An update keeps the elements that did not change, so you can use it
for text that arrives in parts.

```js
import { createMarkdownController } from "@cofob/design-system-markdown";

const controller = createMarkdownController(element, { source: "Read" });
controller.setSource("Read the **guide**.");
controller.update({ breaks: true });
controller.destroy();
```

## React

```tsx
import { Markdown } from "@cofob/design-system-markdown/react";

<Markdown source="Read the **guide**." externalLinks="new-tab" />;
```

The component also works in a server component. Only code blocks run on the client.

## Svelte

```svelte
<script lang="ts">
  import { Markdown } from "@cofob/design-system-markdown/svelte";
</script>

<Markdown source="Read the **guide**." externalLinks="new-tab" />
```

## Code from Shiki

`createShikiTransformer()` gives code from Shiki the markup of `CodeBlock`, for example in Astro:

```js
import { createShikiTransformer } from "@cofob/design-system-markdown";

export default {
  markdown: { shikiConfig: { theme: "css-variables", transformers: [createShikiTransformer()] } },
};
```

The first line of a code block can have a title and marked lines: `title="theme.ts" {1,4-6}`. The renderers read it
too. `parseCodeMeta()` returns both as an object.

## Options

The options have the same names everywhere. All are optional.

| Option                                  | Default                   | Effect                                                                                   |
| --------------------------------------- | ------------------------- | ---------------------------------------------------------------------------------------- |
| `size`                                  | `"narrow"`                | Largest width: `narrow`, `default`, or `full`.                                           |
| `inline`                                | `false`                   | Reads only inline syntax and renders a `span`.                                           |
| `breaks`                                | `false`                   | Shows single line breaks.                                                                |
| `features`                              | all on                    | Turns off `tables`, `taskLists`, `strikethrough`, `autolinks`, `footnotes`, or `images`. |
| `html`                                  | `"escape"`                | Shows HTML as text. `"omit"` removes tags, and HTML blocks with their text.              |
| `components`                            |                           | Replaces the rendering of a node.                                                        |
| `headingOffset`                         | `0`                       | Adds to each heading level.                                                              |
| `headingIds`, `headingLinks`            | `false`                   | Gives headings an ID, and a link to it.                                                  |
| `idPrefix`                              |                           | Start of heading and footnote IDs.                                                       |
| `linkProtocols`, `imageProtocols`       | see [Security](#security) | Allowed URL protocols.                                                                   |
| `transformLinkUrl`, `transformImageUrl` |                           | Changes a URL, or removes it with `null`.                                                |
| `externalLinks`                         | `"same-tab"`              | Opens other sites in a new tab with `"new-tab"`.                                         |
| `linkRel`                               |                           | `rel` of links to other sites.                                                           |
| `imageLoading`                          | `"lazy"`                  | Native `loading` attribute.                                                              |
| `copyable`, `showLanguage`              | `true`                    | Copy button and language of code blocks.                                                 |
| `highlight`                             |                           | Splits code into tokens.                                                                 |
| `labels`                                | English                   | Texts for translation.                                                                   |

### Components

Keys are the node names of [mdast](https://github.com/syntax-tree/mdast), for example `heading`, `link`, or `code`.
React takes components, Svelte takes snippets, and HTML takes functions that return a string. In React, define the
components outside of the render function, or they lose their state on each render.

```js
import { escapeHtml, renderMarkdown } from "@cofob/design-system-markdown";

renderMarkdown(source, {
  components: {
    // `children` is HTML. Escape all other values.
    link: ({ href, children }) => `<a href="${escapeHtml(href)}">${children}</a>`,
  },
});
```

If `createMarkdownController()` renders a code block inside a custom component, only `initDesignSystem()` starts its copy
button.

### Footnotes

If a page has the text of more than one `renderMarkdown()` call with footnotes, give each call its own `idPrefix`. The
other renderers do this themselves.

### Table of contents

`getMarkdownHeadings(source, options)` returns `{ id, level, text }` for each heading. Give it the same `idPrefix`,
`headingOffset`, `features`, and `html` as the renderer.

### Highlighting

`highlight(code, language, meta)` returns tokens: `{ value, kind?, className?, style? }`. `kind` uses the colors of the
design system: `command`, `option`, `number`, `string`, `variable`, `operator`, and `comment`. If the function throws, the
code has no colors.

## Security

- HTML in the source never becomes markup.
- Links can use `http`, `https`, `mailto`, and `tel`. Images can use `http` and `https`. Relative URLs are always allowed.
  Other links become text. The check runs after `transformLinkUrl` and `transformImageUrl`.
- Your own `components` and `highlight` are trusted.
- An image request tells the image server the address of the reader. For untrusted text, set `features.images` to `false`
  or `imageProtocols` to `[]`.
- Set `idPrefix` if you use `headingIds` with untrusted text, so that a heading cannot take an ID of your page.
- Limit the length of untrusted text. For some patterns, twice the length needs four times as long: 10,000 characters can
  need several seconds.

## License

See `LICENSE`.
