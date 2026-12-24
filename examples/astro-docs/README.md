# astro-docs

Documentation of a command-line tool, `relay`. The tool does not exist. There are 15 pages: most are Markdown, and
the pages with generated or interactive parts are Astro.

## Run

```sh
npm run dev
npm run build    # writes dist/
npm run preview
```

## Files to read first

- `src/data/site.ts`: all pages. The sidebar, the previous and next links, and the search use this list.
- `src/layouts/Docs.astro`: layout of a page
- `markdown/directives.mjs`: notes, steps, tabs, and other additions to Markdown
- `src/components/ConfigBuilder.tsx` and `src/data/config.ts`: the form that writes `relay.json`
- `src/data/openapi.json`: the source of the page about the HTTP API

To add a page, create a Markdown file in `src/pages` and add a line to `src/data/site.ts`.

## Markdown

| Syntax                                         | Result                                             |
| ---------------------------------------------- | -------------------------------------------------- |
| ` ```js title="app.js" {2,4-6} `               | Code with a file name and marked lines             |
| ` ```console `                                 | Commands after `$` with a copy button, and outputs |
| `:::note`, `:::tip`, `:::warning`, `:::danger` | Alert. `:::note[Title]` adds a title.              |
| `:::steps` around headings                     | Numbered steps                                     |
| `::::tabs{sync=os}` with `:::tab[Linux]`       | Tabs. The choice stays on all pages.               |
| `:::files` around code blocks                  | One code block with a tab for each file            |
| `::diagram[Caption]{name=flow}`                | `src/diagrams/flow.svg` in the page                |
| `::recording[Label]{file=first-webhook.cast}`  | Terminal recording from `public/recordings`        |
| `::since{version=2.2}`                         | Label that shows when an option was added          |
| `:kbd[Ctrl+C]`                                 | Keys                                               |

## Decisions to keep

- The layout uses HTML classes, `initDesignSystem()`, and React components from `@cofob/design-system-react/static`, which
  become HTML in the build. The Markdown pages load no React or Svelte code.
- `src/styles/docs.css` has only the width of the site, the diagrams, and the retry schedule. `readableText` of
  `Prose` limits the lines of text. `narrowSide` of `Split` hides the contents on small screens. Navigation is not
  printed, and `cf-screen-only` hides the end of the page on paper.
- Only the parts that calculate something are islands: the configuration form and the retry schedule.
- Astro 7 reads Markdown with Sätteri. The plugins in `markdown/` are Sätteri plugins, not remark or rehype plugins.
- `createShikiTransformer()` gives code the markup of `CodeBlock`. The directives render React components to HTML in the
  build, and `initDesignSystem()` starts them.
- Tabs with the same `data-sync-key` have the same selection on all pages. `src/scripts/docs.ts` sets the first
  operating system.
- The search index is one JSON file from the build. The browser loads it with the first search.
- Links in Markdown start at the root of the site. The build adds the base path.
- The version menu does not open other pages. It marks what the selected version does not have.
- Feedback stays in `localStorage`. Replace `src/scripts/feedback.ts` to send it to a server.

## Components

Alert, AppShell, AsciinemaPlayer, Badge, Breadcrumbs, Button, CodeBlock, CommandPalette, Container, DescriptionList,
EmptyState, FieldList, Figure, Form, Grid, Heading, IconButton, Inline, Kbd, Link, Navbar, PageLinks, Prose, Section,
SegmentedControl, Select, Separator, Sidebar, SkipLink, Slider, Split, Stack, Switch, Table, TableOfContents, Tabs,
TerminalCodeBlock, Text, Textarea, TextField, ThemeToggle, Timeline
