import { CodeBlock } from "@cofob/design-system-react";

const code = `server:
  port: 8080
  host: 127.0.0.1
log:
  level: info`;

export function CodeBlockHighlightedLinesExample() {
  return <CodeBlock language="yaml" code={code} highlightLines={[2, 5]} />;
}
