import { CodeBlock } from "@cofob/design-system-react";

export function CodeBlockLabelsExample() {
  return (
    <CodeBlock
      language="bash"
      code="export API_URL=https://api.example.com"
      copyLabel="Copy variable"
      copiedLabel="Variable copied"
      copyErrorLabel="Copy failed"
      copyResetAfter={4000}
    />
  );
}
