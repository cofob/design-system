import { Button, Inline } from "@cofob/design-system-react";

export function ButtonVariantsExample() {
  return (
    <Inline gap="sm">
      <Button>Publish</Button>
      <Button variant="secondary">Preview</Button>
      <Button variant="ghost">Cancel</Button>
      <Button variant="danger">Delete</Button>
    </Inline>
  );
}
