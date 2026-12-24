import { Button, ColorField, Stack } from "@cofob/design-system-react";

export function ColorFieldFormExample() {
  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <Stack>
        <ColorField label="Brand color" name="brand-color" required />
        <Button type="submit">Save</Button>
      </Stack>
    </form>
  );
}
