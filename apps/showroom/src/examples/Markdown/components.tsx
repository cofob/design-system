import type { MarkdownComponents } from "@cofob/design-system-markdown/react";
import { Markdown } from "@cofob/design-system-markdown/react";
import "@cofob/design-system-markdown/styles.css";
import { Alert, Link } from "@cofob/design-system-react";

const source = `Restart the server after the update.

> The restart takes about one minute.

See the [status page](/status).`;

const components: MarkdownComponents = {
  blockquote: ({ children }) => <Alert tone="warning">{children}</Alert>,
  link: ({ href, children }) => (
    <Link href={href} quiet>
      {children}
    </Link>
  ),
};

export function MarkdownComponentsExample() {
  return <Markdown source={source} components={components} />;
}
