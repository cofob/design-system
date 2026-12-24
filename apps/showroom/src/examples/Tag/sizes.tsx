import { Inline, Tag } from "@cofob/design-system-react";

export function TagSizesExample() {
  return (
    <Inline gap="sm">
      <Tag size="sm">Small</Tag>
      <Tag>Medium</Tag>
      <Tag size="lg">Large</Tag>
    </Inline>
  );
}
