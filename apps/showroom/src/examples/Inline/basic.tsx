import { Button, Inline } from "@cofob/design-system-react";

export function InlineExample() {
  return (
    <Inline gap="sm">
      <Button>Save</Button>
      <Button variant="secondary">Cancel</Button>
    </Inline>
  );
}
