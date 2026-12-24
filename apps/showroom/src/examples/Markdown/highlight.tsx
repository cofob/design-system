import { tokenizeBashCommand } from "@cofob/design-system-css";
import { Markdown } from "@cofob/design-system-markdown/react";
import "@cofob/design-system-markdown/styles.css";

const source = `~~~bash
npm install @cofob/design-system-markdown --save
~~~`;
const highlight = (code: string, language: string | undefined) =>
  language === "bash" ? tokenizeBashCommand(code) : undefined;

export function MarkdownHighlightExample() {
  return <Markdown source={source} highlight={highlight} />;
}
