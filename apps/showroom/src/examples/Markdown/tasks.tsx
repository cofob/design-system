import { Markdown } from "@cofob/design-system-markdown/react";
import "@cofob/design-system-markdown/styles.css";

const source = `- [x] Write the tests
- [x] Update the changelog
- [ ] Publish the packages
  - [ ] npm
  - [ ] GitHub Packages`;

export function MarkdownTasksExample() {
  return <Markdown source={source} />;
}
