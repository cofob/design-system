import { Inline, Link } from "@cofob/design-system-react";

export function LinkUnderlineExample() {
  return (
    <Inline gap="lg">
      <Link href="/blog/" underline="always">
        Blog
      </Link>
      <Link href="/projects/" underline="hover">
        Projects
      </Link>
      <Link href="/about/" underline="none">
        About
      </Link>
    </Inline>
  );
}
