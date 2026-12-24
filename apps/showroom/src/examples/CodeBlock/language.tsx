import { CodeBlock } from "@cofob/design-system-react";

const code = `import { initDesignSystem } from "@cofob/design-system-css";

initDesignSystem();`;

export function CodeBlockLanguageExample() {
  return <CodeBlock language="typescript" code={code} />;
}
