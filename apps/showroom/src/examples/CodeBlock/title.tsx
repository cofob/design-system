import { CodeBlock } from "@cofob/design-system-react";

const code = `import { initDesignSystem } from "@cofob/design-system-css";

initDesignSystem();`;

export function CodeBlockTitleExample() {
  return <CodeBlock language="typescript" title="src/main.ts" code={code} />;
}
