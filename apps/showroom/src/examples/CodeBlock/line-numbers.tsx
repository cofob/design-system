import { CodeBlock } from "@cofob/design-system-react";

const code = `server:
  port: 8080
  host: 127.0.0.1
log:
  level: info`;

export function CodeBlockLineNumbersExample() {
  return <CodeBlock language="yaml" code={code} lineNumbers />;
}
