import { Markdown } from "@cofob/design-system-markdown/react";
import "@cofob/design-system-markdown/styles.css";

const source = `| Service | Status     | Latency |
| :------ | :--------- | ------: |
| API     | Healthy    |   42 ms |
| Search  | \`degraded\` |  310 ms |`;

export function MarkdownTableExample() {
  return <Markdown source={source} />;
}
