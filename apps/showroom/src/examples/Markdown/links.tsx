import { Markdown } from "@cofob/design-system-markdown/react";
import "@cofob/design-system-markdown/styles.css";

const source = `See [Theming](wiki:Theming), the [source](https://github.com/cofob/design-system), or the [channel](irc://irc.example/design).`;
const transformLinkUrl = (url: string) => url.replace(/^wiki:/, "/wiki/");

export function MarkdownLinksExample() {
  return (
    <Markdown
      source={source}
      transformLinkUrl={transformLinkUrl}
      linkProtocols={["https", "irc"]}
      externalLinks="new-tab"
    />
  );
}
