import { Inline } from "@cofob/design-system-react";

export function InlineListExample() {
  return (
    <Inline as="ul" gap="sm" role="list">
      <li>Design</li>
      <li>Code</li>
      <li>Music</li>
    </Inline>
  );
}
