import { Badge, Inline } from "@cofob/design-system-react";

export function BadgeTonesExample() {
  return (
    <Inline gap="sm">
      <Badge tone="neutral">Draft</Badge>
      <Badge tone="accent">New</Badge>
      <Badge tone="info">Scheduled</Badge>
      <Badge tone="success">Published</Badge>
      <Badge tone="warning">Outdated</Badge>
      <Badge tone="danger">Build failed</Badge>
    </Inline>
  );
}
