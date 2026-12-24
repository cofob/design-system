import { CodeBlock } from "@cofob/design-system-react";

export function CodeBlockNoCopyExample() {
  return <CodeBlock language="json" copyable={false} code={`{ "status": "ok" }`} />;
}
