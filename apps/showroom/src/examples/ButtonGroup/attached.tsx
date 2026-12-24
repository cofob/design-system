import { Button, ButtonGroup } from "@cofob/design-system-react";

export function ButtonGroupAttachedExample() {
  return (
    <ButtonGroup label="History" attached>
      <Button variant="secondary">Undo</Button>
      <Button variant="secondary">Redo</Button>
    </ButtonGroup>
  );
}
