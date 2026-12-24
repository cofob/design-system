import { Button, Stack, TextField } from "@cofob/design-system-react";

export function ButtonFormExample() {
  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <Stack gap="md">
        <TextField label="Email" name="email" type="email" required />
        <Button type="submit" fullWidth>
          Subscribe
        </Button>
      </Stack>
    </form>
  );
}
