import { Markdown } from "@cofob/design-system-markdown/react";
import "@cofob/design-system-markdown/styles.css";

const source = `## Release notes

Text can be **strong**, _emphasized_, ~~removed~~, or \`code\`.
A bare address becomes a link: https://design.cofob.dev

1. Build the site.
2. Publish it:
   - to staging
   - to production

---

The cache lives for one day.[^cache]

> Check the preview before you publish.

[^cache]: Files with a hash in the name live for a year.`;

export function MarkdownSyntaxExample() {
  return <Markdown source={source} size="default" headingOffset={1} />;
}
