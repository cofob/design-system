import { Markdown } from "@cofob/design-system-markdown/react";
import "@cofob/design-system-markdown/styles.css";

const source = `~~~js
applyTheme("system");
~~~`;

export function MarkdownPlainCodeExample() {
  return <Markdown source={source} copyable={false} showLanguage={false} />;
}
