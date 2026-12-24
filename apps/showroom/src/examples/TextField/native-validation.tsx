import { Button, Stack, TextField } from "@cofob/design-system-react";

export function TextFieldNativeValidationExample() {
  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <Stack>
        <TextField label="Work email" name="work-email" type="email" required />
        <Button type="submit">Subscribe</Button>
      </Stack>
    </form>
  );
}
