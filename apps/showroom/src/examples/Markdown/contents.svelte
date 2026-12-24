<script lang="ts">
  import { getMarkdownHeadings } from "@cofob/design-system-markdown";
  import { Markdown } from "@cofob/design-system-markdown/svelte";
  import "@cofob/design-system-markdown/styles.css";
  import { Grid, TableOfContents } from "@cofob/design-system-svelte";

  const source = `## Install

Add the package.

### Requirements

Node.js 24 or later.

## Configure

Set the theme. See [Install](#install).`;

  const idPrefix = "guide-";
  const items = getMarkdownHeadings(source, { idPrefix }).map(({ id, text }) => ({ id, label: text }));
</script>

<Grid columns={2}>
  <TableOfContents {items} />
  <Markdown {source} headingLinks {idPrefix} />
</Grid>
