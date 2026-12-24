import { Markdown } from "@cofob/design-system-markdown/react";
import "@cofob/design-system-markdown/styles.css";

const source = `~~~js
const theme = "dark";
applyTheme(theme);
~~~`;

export function MarkdownCodeExample() {
  return <Markdown source={source} />;
}
