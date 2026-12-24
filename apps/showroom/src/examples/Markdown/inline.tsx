import { Markdown } from "@cofob/design-system-markdown/react";
import "@cofob/design-system-markdown/styles.css";

const source = `Fix the **crash** in \`parse()\` with empty lists`;

export function MarkdownInlineExample() {
  return <Markdown source={source} inline />;
}
