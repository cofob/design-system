import { CodeBlock } from "@cofob/design-system-react";

export function CodeBlockHiddenLanguageExample() {
  return <CodeBlock language="css" showLanguage={false} code={`@import "@cofob/design-system-css";`} />;
}
