import { Link, VisuallyHidden } from "@cofob/design-system-react";

export function VisuallyHiddenExample() {
  return (
    <Link href="/releases/2.1/">
      Read more<VisuallyHidden> about version 2.1</VisuallyHidden>
    </Link>
  );
}
