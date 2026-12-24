import { CodeBlock, Tabs } from "@cofob/design-system-react";

const tabs = [
  { id: "react", label: "React", content: <CodeBlock code="npm install @cofob/design-system-react" /> },
  { id: "svelte", label: "Svelte", content: <CodeBlock code="npm install @cofob/design-system-svelte" /> },
];

export function CodeBlockTabsExample() {
  return <Tabs label="Framework" items={tabs} />;
}
