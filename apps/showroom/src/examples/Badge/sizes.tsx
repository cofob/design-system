import { Badge, Inline } from "@cofob/design-system-react";

export function BadgeSizesExample() {
  return (
    <Inline gap="sm">
      <Badge size="sm">Small</Badge>
      <Badge size="md">Medium</Badge>
      <Badge size="lg">Large</Badge>
    </Inline>
  );
}
