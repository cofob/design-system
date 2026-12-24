import { Inline, Link, Separator } from "@cofob/design-system-react";

export function SeparatorDecorativeExample() {
  return (
    <Inline>
      <Link href="/privacy/">Privacy</Link>
      <Separator orientation="vertical" decorative />
      <Link href="/terms/">Terms</Link>
    </Inline>
  );
}
