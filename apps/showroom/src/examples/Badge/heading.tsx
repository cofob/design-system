import { Badge, Heading, Inline } from "@cofob/design-system-react";

export function BadgeHeadingExample() {
  return (
    <Inline gap="sm">
      <Heading level={3} size="sm">
        Search
      </Heading>
      <Badge tone="accent">Beta</Badge>
    </Inline>
  );
}
