import { Button, NumberField, Stack } from "@cofob/design-system-react";

export function NumberFieldFormExample() {
  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <Stack>
        <NumberField label="Amount, €" name="amount" min={5} step={5} required />
        <Button type="submit">Donate</Button>
      </Stack>
    </form>
  );
}
