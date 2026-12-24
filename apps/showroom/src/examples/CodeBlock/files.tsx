import { CodeBlock } from "@cofob/design-system-react";

const files = [
  { name: "relay.yaml", code: "server:\n  port: 8080", highlightLines: [2] },
  { name: "compose.yaml", code: 'services:\n  relay:\n    ports: ["8080:8080"]' },
];

export function CodeBlockFilesExample() {
  return <CodeBlock files={files} />;
}
