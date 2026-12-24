import { Markdown } from "@cofob/design-system-markdown/react";
import "@cofob/design-system-markdown/styles.css";

const source = `### Backups

Link to this section with [#policy-backups](#backups).`;

export function MarkdownHeadingIdsExample() {
  return <Markdown source={source} headingIds idPrefix="policy-" />;
}
