# cofob-dev

A personal site and blog: home page, post list with search and tags, two posts, an RSS feed, and a 404 page. The output is static files.

It is a small version of [cofob.dev](https://github.com/cofob/cofob.dev) by cofob (Egor Ternovoi). The structure, the diagram, the recording, and the shortened posts come from that site, under the [cofob.dev License](https://cofob.dev/license/): non-commercial use, with credit and a link to the source. Replace the name, the posts, and the diagram with your own.

## Run

```sh
npm run dev
npm run build    # writes build/
npm run preview
```

## Files to read first

- `src/routes/+layout.svelte`: stylesheet, theme, navbar, footer
- `src/lib/posts.ts`: reads the frontmatter of `src/posts/*.md`
- `src/routes/blog/+page.svelte`: search and tag filter
- `src/posts/codex-start.md`: a Markdown post with components
- `mdsvex.config.js`: heading IDs for the table of contents, and code blocks
- `src/lib/feed.ts`: writes the RSS file, and reads it for `/feed/`

## Decisions to keep

- The root layout imports `@cofob/design-system-css/index.css` one time. The components do not add CSS.
- `ThemeScript` is in `<svelte:head>`, so the saved theme is set before the first paint. `ThemeProvider` contains the page.
- `prerender = true` in `src/routes/+layout.ts` writes each page to HTML. Posts are readable without JavaScript. Search and tags need it.
- The selected tag is in the URL. The page reads it after navigation, because a prerendered page has no query string.
- `src/lib/PostContent.svelte` is the layout of mdsvex. A Markdown code block becomes a `CodeBlock`, and a Markdown table becomes a `Table`.
- `/rss.xml` is written at build time. `/feed/` reads this file in the browser, so an error in the feed is visible there.
- `src/app.css` only prints the address after each external link. All other styles come from the components.
- `404.html` is the fallback page of adapter-static. Your host must serve it for unknown paths.

## Add a post

Create `src/posts/my-post.md`. The filename is the URL.

```md
---
title: My post
description: One sentence for the list.
published: "2026-12-23"
tags: [notes]
---

Text.
```

After the language of a code block, write a title and the numbers of marked lines: ` ```sh title="run.sh" {2,4-6} `. Files of a post, such as images, are in `static/blog/<slug>/`.

Before you publish the site, change `ORIGIN` in `src/lib/feed.ts`.

## Components

AppShell, SkipLink, Navbar, ThemeToggle, BlueLine, Heading, Text, Link, Container, Section, Stack, Inline, LatestPostCard, PostCard, SearchResultCard, SearchField, Tag, EmptyState, Prose, Alert, Table, ResponsiveImage, CodeBlock, TerminalCodeBlock, AsciinemaPlayer, ChatThread, TableOfContents, Split, Separator, PageLinks, List, CopyButton, Button, Skeleton, Footer
