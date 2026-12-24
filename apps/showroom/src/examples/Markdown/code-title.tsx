import { Markdown } from "@cofob/design-system-markdown/react";
import "@cofob/design-system-markdown/styles.css";

const source = `~~~js title="theme.js" {2}
const theme = "dark";
applyTheme(theme);
~~~`;

export function MarkdownCodeTitleExample() {
  return <Markdown source={source} />;
}
