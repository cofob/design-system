import { getMarkdownHeadings } from "@cofob/design-system-markdown";
import { Markdown } from "@cofob/design-system-markdown/react";
import "@cofob/design-system-markdown/styles.css";
import { Grid, TableOfContents } from "@cofob/design-system-react";

const source = `## Install

Add the package.

### Requirements

Node.js 24 or later.

## Configure

Set the theme. See [Install](#install).`;

const idPrefix = "guide-";
const items = getMarkdownHeadings(source, { idPrefix }).map(({ id, text }) => ({ id, label: text }));

export function MarkdownContentsExample() {
  return (
    <Grid columns={2}>
      <TableOfContents items={items} />
      <Markdown source={source} headingLinks idPrefix={idPrefix} />
    </Grid>
  );
}
