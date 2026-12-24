import { Markdown } from "@cofob/design-system-markdown/react";
import "@cofob/design-system-markdown/styles.css";

const source = `Kind regards,
Alex`;

export function MarkdownLineBreaksExample() {
  return <Markdown source={source} breaks />;
}
