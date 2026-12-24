import { Button, Inline, TextField } from "@cofob/design-system-react";

export function InlineFieldExample() {
  return (
    <Inline gap="sm" align="end" wrap={false}>
      <TextField label="New step" />
      <Button variant="secondary">Add</Button>
    </Inline>
  );
}
