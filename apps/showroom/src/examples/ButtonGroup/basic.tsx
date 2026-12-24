import { Button, ButtonGroup } from "@cofob/design-system-react";

export function ButtonGroupExample() {
  return (
    <ButtonGroup label="Draft actions">
      <Button>Publish</Button>
      <Button variant="secondary">Save draft</Button>
    </ButtonGroup>
  );
}
