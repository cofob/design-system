import { Badge, Inline } from "@cofob/design-system-react";

export function BadgeVariantsExample() {
  return (
    <Inline gap="sm">
      <Badge tone="accent">Soft</Badge>
      <Badge tone="accent" variant="solid">
        Solid
      </Badge>
      <Badge tone="accent" variant="outline">
        Outline
      </Badge>
    </Inline>
  );
}
